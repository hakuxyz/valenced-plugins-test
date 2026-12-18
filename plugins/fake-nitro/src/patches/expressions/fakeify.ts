import { Stores } from '@valenced/discord/flux'
import { getModuleWithImportedPath } from '@valenced/discord/utils/modules/finders'
import { getModules } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
import { getInitializedModuleExports } from '@valenced/modules/metro'
import { instead } from '@valenced/patcher'
import { canActuallyUse, ProductCatalog } from '../..'
import { promptNoPermissionsContinueAnyway } from '../../components/NoPermissionsAlert'
import { promptUnsupportedStickerAlert as showUnsupportedStickerAlert } from '../../components/UnsupportedStickerAlert'
import type { DiscordModules } from '@valenced/discord/types'
import type { FC, MemoExoticComponent } from 'react'
import type { FakeNitroPluginContext } from '../..'
import type {
	BasicChannel,
	BasicEmoji,
	BasicMessageData,
	BasicSticker,
	EmojiConstants,
	EmojiPickerList,
} from './types'

const EMBED_LINKS = 1n << 14n
const USE_EXTERNAL_STICKERS = 1n << 37n

let EmojiUtilsTarget: any

export default function fakeifyExpressions(api: FakeNitroPluginContext) {
	patchEmojiPicker(api)
	patchSendAndEditMessages(api)
}

function patchEmojiPicker({
	cleanup,
	unscoped: {
		discord: {
			utils: {
				modules: {
					finders: { lookupModuleWithImportedPath },
				},
			},
		},
		patcher: { before },
	},
}: FakeNitroPluginContext) {
	const seen = new Set<any>()

	function patchEmojiUtils(exports: any) {
		const target =
			typeof exports?.default?.getEmojiUnavailableReason === 'function'
				? exports.default
				: typeof exports?.getEmojiUnavailableReason === 'function'
					? exports
					: null
		if (!target || seen.has(target)) return

		const [EmojiConstants] = lookupModuleWithImportedPath<EmojiConstants>(
			'modules/emojis/EmojiConstants.tsx',
		)
		if (!EmojiConstants) return

		seen.add(target)
		EmojiUtilsTarget = target

		const ALLOWED_INTENTIONS = new Set([
			EmojiConstants.EmojiIntention.CHAT,
			EmojiConstants.EmojiIntention.AUTO_SUGGESTION,
		])

		cleanup(
			instead(
				target,
				'getEmojiUnavailableReason',
				function (args: any[], orig: (...a: any[]) => any) {
					const [{ intention, bypass } = {} as any] = args ?? []
					if (ALLOWED_INTENTIONS.has(intention) && !bypass) return null
					return orig.apply(this, args)
				},
			),
		)

		cleanup(
			getModuleWithImportedPath(
				'modules/emoji_picker/native/components/EmojiPickerList.tsx',
				(EmojiPickerListModule: {
					default: MemoExoticComponent<EmojiPickerList>
				}) => {
					const emptySet = new Set<string>()
					cleanup(
						before(EmojiPickerListModule.default, 'type', (args: [any]) => {
							const [props] = args
							if (ALLOWED_INTENTIONS.has(props?.emojiPickerIntention)) {
								for (const cat of props?.categories ?? []) {
									if (cat && 'emojisDisabled' in cat) {
										cat.emojisDisabled = emptySet
										cat.isNitroLocked = false
									}
								}
							}
							return args
						}),
					)
				},
			),
		)

		cleanup(
			getModuleWithImportedPath<{
				default: FC<{ stickers: BasicSticker[] }>
			}>(
				'modules/stickers/native/StickerPickerListRow.tsx',
				StickerPickerListRowModule => {
					cleanup(
						before(StickerPickerListRowModule, 'default', (args: [any]) => {
							const [props] = args
							if (Array.isArray(props?.stickers)) {
								props.stickers = props.stickers.map((sticker: any) => ({
									...sticker,
									available: true,
								}))
							}
							return args
						}),
					)
				},
			),
		)
	}

	const metroModules = (globalThis as any).__r?.getModules?.()
	if (metroModules) {
		for (const [id] of metroModules) {
			const exports = getInitializedModuleExports(id)
			if (exports) patchEmojiUtils(exports)
		}
	}

	cleanup(
		getModuleWithImportedPath<any>('utils/EmojiUtils.tsx', patchEmojiUtils),
		getModuleWithImportedPath<any>(
			'utils/EmojiUtilsPlatformed.native.tsx',
			patchEmojiUtils,
		),
		getModules(withProps('getEmojiUnavailableReason'), patchEmojiUtils),
	)
}

function patchSendAndEditMessages({
	cleanup,
	jsonStorage: storage,
}: FakeNitroPluginContext) {
	cleanup(
		getModules(
			withProps<{
				sendMessage: (
					channelId: string,
					data: BasicMessageData,
					_: unknown,
					extraData: object,
				) => Promise<any>
				editMessage: (
					channelId: string,
					_: unknown,
					data: BasicMessageData,
				) => Promise<any>
				sendStickers: (
					channelId: string,
					stickerIds: string[],
					_: unknown,
					extraData: object,
				) => Promise<any>
			}>('sendMessage'),
			(MessageActionCreators: any) => {
				const PermissionStore =
					Stores.PermissionStore as DiscordModules.Flux.Store<{
						can: (perm: bigint, channel: BasicChannel) => boolean
					}>

				const ChannelStore = Stores.ChannelStore as DiscordModules.Flux.Store<{
					getChannel: (id: string) => BasicChannel | undefined
				}>

				const StickersStore =
					Stores.StickersStore as DiscordModules.Flux.Store<{
						getStickerById(id: string): BasicSticker | undefined
					}>

				async function patchSendOrEditArgs(
					channelId: string,
					data: BasicMessageData,
				) {
					const settings = await storage.get()
					const channel = ChannelStore.getChannel(channelId)

					const canEmbedLinks =
						channel &&
						(channel.isPrivate() || PermissionStore.can(EMBED_LINKS, channel))

					let bypassed = false

					function replaceEmoji(emoji: BasicEmoji) {
						const link = buildEmojiUrl(emoji, settings.expressions.emojis.size)
						const replacement = linkWithConfig(
							link,
							emoji.name,
							settings.expressions.hyperlink,
						)
						const full = buildEmojiString(emoji)
						if (data.content.includes(full)) {
							data.content = data.content.replace(full, replacement)
							return
						}
						const byId = new RegExp(`<a?:[^:>]+:${emoji.id}>`)
						if (byId.test(data.content)) {
							data.content = data.content.replace(byId, replacement)
							return
						}
						const byName = `:${emoji.name}:`
						if (data.content.includes(byName)) {
							data.content = data.content.replace(byName, replacement)
						}
					}

					if (data.invalidEmojis?.length) {
						bypassed = true
						for (const emoji of data.invalidEmojis) replaceEmoji(emoji)
						data.invalidEmojis = []
					}

					if (data.validNonShortcutEmojis?.length) {
						const bypassedEmojis = new Set<BasicEmoji>()

						for (const emoji of data.validNonShortcutEmojis) {
							const unavailableReason =
								typeof EmojiUtilsTarget?.getEmojiUnavailableReason ===
								'function'
									? EmojiUtilsTarget.getEmojiUnavailableReason({
											channel,
											emoji,
											bypass: true,
										})
									: null

							if (unavailableReason === null) continue

							bypassedEmojis.add(emoji)
							replaceEmoji(emoji)
						}

						data.validNonShortcutEmojis = data.validNonShortcutEmojis.filter(
							(e: BasicEmoji) => !bypassedEmojis.has(e),
						)

						bypassed ||= bypassedEmojis.size > 0
					}

					if (
						bypassed &&
						settings.expressions.checkPermission &&
						!canEmbedLinks &&
						!(await promptNoPermissionsContinueAnyway())
					) {
						throw new Error('Fake Nitro: Canceled by user')
					}
				}

				function findMessageData(args: any[]) {
					for (const arg of args) {
						if (
							arg &&
							typeof arg === 'object' &&
							!Array.isArray(arg) &&
							typeof arg.content === 'string'
						)
							return arg
					}
				}

				cleanup(
					instead(
						MessageActionCreators,
						'sendMessage',
						async function (args: any[], orig: (...a: any[]) => any) {
							const settings = await storage.get()
							if (settings.expressions.emojis.size) {
								const data = findMessageData(args)
								if (data) await patchSendOrEditArgs(args[0], data)
							}
							return orig.apply(this, args)
						},
					),
					instead(
						MessageActionCreators,
						'editMessage',
						async function (args: any[], orig: (...a: any[]) => any) {
							const settings = await storage.get()
							if (settings.expressions.emojis.size) {
								const data = findMessageData(args)
								if (data) await patchSendOrEditArgs(args[0], data)
							}
							return orig.apply(this, args)
						},
					),
					instead(
						MessageActionCreators,
						'sendStickers',
						async function (args: any[], original: (...a: any[]) => any) {
							const settings = await storage.get()
							if (!settings.expressions.stickers.size)
								return await original.apply(this, args)

							const [channelId, stickerIds, _, extra] = args
							const channel = ChannelStore.getChannel(channelId)
							if (!channel) return

							const isPrivateChannel = channel.isPrivate()
							const canUseExternalStickers =
								canActuallyUse(ProductCatalog.STICKERS_EVERYWHERE) &&
								(isPrivateChannel ||
									PermissionStore.can(USE_EXTERNAL_STICKERS, channel))
							const canEmbedLinks =
								isPrivateChannel || PermissionStore.can(EMBED_LINKS, channel)

							const stickers = (stickerIds as string[])
								.map((id: string) => {
									const sticker = StickersStore.getStickerById(id)
									if (
										!sticker ||
										'pack_id' in sticker ||
										(sticker.available &&
											(canUseExternalStickers ||
												sticker.guild_id === channel?.guild_id))
									)
										return undefined

									const link = buildStickerUrl(
										sticker,
										settings.expressions.stickers.size,
									)
									return linkWithConfig(
										link,
										sticker.name,
										settings.expressions.hyperlink,
									)
								})
								.filter(Boolean)

							if (stickers.length) {
								if (
									!canEmbedLinks &&
									settings.expressions.checkPermission &&
									!(await promptNoPermissionsContinueAnyway())
								) {
									throw new Error('Fake Nitro: Canceled by user')
								}

								return await MessageActionCreators.sendMessage(
									channelId,
									{ content: stickers.join(' ') },
									_,
									extra,
								)
							}

							return await original.apply(this, args)
						},
					),
				)
			},
		),
	)
}

function buildEmojiString(emoji: BasicEmoji) {
	return `<${emoji.animated ? 'a' : ''}:${emoji.name.replace(/~\d+$/, '')}:${emoji.id}>`
}

function buildEmojiUrl(emoji: BasicEmoji, size: number) {
	return `https://cdn.discordapp.com/emojis/${emoji.id}.webp?size=${size}&name=${encodeURIComponent(emoji.name)}${emoji.animated ? '&animated=true' : ''}`
}

function buildStickerUrl(sticker: BasicSticker, size: number) {
	return `https://media.discordapp.net/stickers/${sticker.id}.${stickerFormatTypeToExtension(sticker.format_type)}?size=${size}&name=${encodeURIComponent(sticker.name)}`
}

function stickerFormatTypeToExtension(formatType: number) {
	switch (formatType) {
		case 1:
		case 2:
			return 'png'
		case 3:
			showUnsupportedStickerAlert()
			throw new Error('Fake Nitro: Lottie stickers are not supported')
		case 4:
			return 'gif'
	}
}

function linkWithConfig(
	link: string,
	name: string,
	config: 'invisible' | 'name' | false,
) {
	switch (config) {
		case 'invisible':
			return `[⠀](${link})`
		case 'name':
			return `[${name}](${link})`
		default:
			return link
	}
}
