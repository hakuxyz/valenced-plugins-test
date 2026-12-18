import { Stores } from '@valenced/discord/flux'
import { getModules } from '@valenced/modules/finders'
import { withName, withProps } from '@valenced/modules/finders/filters'
import { after } from '@valenced/patcher'
import { getErrorStack } from '@valenced/utils/error'
import type { DiscordModules } from '@valenced/discord/types'
import type { FakeNitroPluginContext } from '../..'
import type { BasicEmoji, BasicSticker } from './types'

interface RowManager {
	prototype: {
		generate(row: unknown): MessageRow
	}
}

interface AvatarUtils {
	getEmojiURL(options: { id: string; animated: boolean; size: number }): string
}

interface StickersUtils {
	getStickerAssetUrl(
		sticker: Pick<BasicSticker, 'id' | 'format_type'>,
	): string | null
}

interface ContentNode {
	type?: string
	content?: unknown
	target?: unknown
	jumboable?: boolean
}

interface RowSticker {
	id: string
	name: string
	format_type: number
	asset: string
	url: string
	width: number
	height: number
	renderMode: number
	accessibilityLabel: string
	accessibilityHint: string
}

interface MessageRow {
	type?: number
	message?: RowMessage
}

interface RowMessage {
	content?: ContentNode[]
	embeds?: { type?: string; url?: string }[]
	stickers?: RowSticker[]
	attachments?: unknown[]
	useAttachmentGridLayout?: boolean
	useAttachmentUploadPreview?: boolean
	referencedMessage?: { message?: RowMessage }
}

interface ExpressionLink {
	kind: 'emojis' | 'stickers'
	id: string
	extension: string
	name?: string
	animated: boolean
}

const MessageRowType = 1
const MaxJumboEmojis = 30
const StickerRenderModeLoop = 0
const StickerSize = 160

const ExpressionUrlRegex =
	/^https:\/\/(?:cdn\.discordapp\.com|media\.discordapp\.net)\/(emojis|stickers)\/(\d+)\.(\w+)/

export default function realifyExpressions({
	plugin,
	cleanup,
	jsonStorage: storage,
}: FakeNitroPluginContext) {
	let AvatarUtils: AvatarUtils | undefined
	let StickersUtils: StickersUtils | undefined

	function createEmojiNode({ id, name, animated }: ExpressionLink) {
		const EmojiStore = Stores.EmojiStore as DiscordModules.Flux.Store<{
			getCustomEmojiById(id: string): BasicEmoji | undefined
		}>

		const emoji = EmojiStore.getCustomEmojiById(id)
		animated ||= emoji?.animated ?? false
		return {
			type: 'customEmoji',
			id,
			alt: emoji?.name ?? name ?? 'emoji',
			src: AvatarUtils!.getEmojiURL({ id, animated, size: 48 }),
			frozenSrc: AvatarUtils!.getEmojiURL({ id, animated: false, size: 48 }),
		}
	}

	function createSticker({ id, name, extension }: ExpressionLink): RowSticker {
		const StickersStore = Stores.StickersStore as DiscordModules.Flux.Store<{
			getStickerById(id: string): BasicSticker | undefined
		}>

		const known = StickersStore.getStickerById(id)
		const sticker = {
			id,
			name: known?.name ?? name ?? 'Sticker',
			format_type: known?.format_type ?? (extension === 'gif' ? 4 : 2),
		}
		return {
			...sticker,
			asset: id,
			url: StickersUtils!.getStickerAssetUrl(sticker) ?? '',
			width: StickerSize,
			height: StickerSize,
			renderMode: StickerRenderModeLoop,
			accessibilityLabel: sticker.name,
			accessibilityHint: '',
		}
	}

	function realify(
		message: RowMessage,
		isReplyPreview = false,
	): RowMessage | undefined {
		const settings = storage.cache?.expressions
		const emojis = settings?.emojis.transform
		const stickers = !isReplyPreview && settings?.stickers.transform
		if (!emojis && !stickers) return

		const emojiIds = new Set<string>()
		const newStickers = new Map<string, RowSticker>()

		const parse = (url: unknown) => {
			const link = parseExpressionUrl(url)
			if (link?.kind === 'emojis' ? emojis : stickers) return link
		}
		const convertNodes = (nodes: ContentNode[]) => {
			let changed = false
			const result: ContentNode[] = []

			for (const node of nodes) {
				const converted = convertNode(node)
				if (converted !== node) changed = true
				if (converted) result.push(converted)
			}

			return changed ? result : nodes
		}

		const convertNode = (node: ContentNode): ContentNode | null => {
			if (node?.type === 'link') {
				const link = parse(node.target)
				if (!link) return node

				if (link.kind === 'emojis') {
					emojiIds.add(link.id)
					return createEmojiNode(link)
				}

				if (!newStickers.has(link.id))
					newStickers.set(link.id, createSticker(link))
				return null
			}

			if (Array.isArray(node?.content)) {
				const content = convertNodes(node.content)
				if (content !== node.content) return { ...node, content }
			}

			return node
		}

		const original = message.content ?? []
		let content = convertNodes(original)
		let removedEmbeds = false
		const embeds = message.embeds?.filter(embed => {
			if (embed?.type !== 'image' && embed?.type !== 'gifv') return true

			const link = parse(embed.url)
			if (!link) return true

			if (link.kind === 'stickers') {
				if (!newStickers.has(link.id))
					newStickers.set(link.id, createSticker(link))
			} else if (!emojiIds.has(link.id)) {
				if (original.length) return true

				if (content.length)
					content = [...content, { type: 'text', content: ' ' }]
				content = [...content, createEmojiNode(link)]
				emojiIds.add(link.id)
			}

			removedEmbeds = true
			return false
		})

		if (content === original && !removedEmbeds && !newStickers.size) return

		content = trimWhitespace(content)
		if (!isReplyPreview && isJumboable(content))
			content = content.map(node => ({ ...node, jumboable: true }))

		const result: RowMessage = { ...message, content, embeds }

		if (newStickers.size)
			result.stickers = [...(message.stickers ?? []), ...newStickers.values()]

		if (removedEmbeds && !embeds?.length && !message.attachments?.length) {
			result.useAttachmentGridLayout = false
			result.useAttachmentUploadPreview = false
		}

		return result
	}

	cleanup(
		getModules(withProps<AvatarUtils>('getEmojiURL'), exports => {
			AvatarUtils = exports
		}),
		getModules(withProps<StickersUtils>('getStickerAssetUrl'), exports => {
			StickersUtils = exports
		}),
		getModules(withName<RowManager>('RowManager'), ({ prototype }) => {
			cleanup(
				after(prototype, 'generate', row => {
					if (
						row?.type !== MessageRowType ||
						!row.message ||
						!AvatarUtils ||
						!StickersUtils
					)
						return row

					try {
						const message = realify(row.message)
						if (message) row.message = message

						const reply = row.message.referencedMessage
						const replyMessage = reply?.message && realify(reply.message, true)
						if (replyMessage)
							row.message = {
								...row.message,
								referencedMessage: { ...reply, message: replyMessage },
							}
					} catch (e) {
						plugin.reportError(`Failed to realify message: ${getErrorStack(e)}`)
					}

					return row
				}),
			)
		}),
	)
}

function parseExpressionUrl(url: unknown): ExpressionLink | undefined {
	if (typeof url !== 'string') return

	const match = ExpressionUrlRegex.exec(url)
	if (!match) return

	const extension = match[3]!.toLowerCase()
	const name = /[?&]name=([^&#]*)/.exec(url)?.[1]

	return {
		kind: match[1] as ExpressionLink['kind'],
		id: match[2]!,
		extension,
		name: name ? safeDecodeURIComponent(name) : undefined,
		animated: extension === 'gif' || /[?&]animated=true(?:[&#]|$)/.test(url),
	}
}

function safeDecodeURIComponent(value: string) {
	try {
		return decodeURIComponent(value)
	} catch {
		return value
	}
}

function isWhitespace(node: ContentNode) {
	return (
		node?.type === 'text' &&
		typeof node.content === 'string' &&
		!node.content.trim()
	)
}
function trimWhitespace(nodes: ContentNode[]) {
	let start = 0
	let end = nodes.length
	while (start < end && isWhitespace(nodes[start]!)) start++
	while (end > start && isWhitespace(nodes[end - 1]!)) end--

	return start === 0 && end === nodes.length ? nodes : nodes.slice(start, end)
}
function isJumboable(nodes: ContentNode[]) {
	let count = 0

	for (const node of nodes) {
		if (node?.type === 'emoji' || node?.type === 'customEmoji') count++
		else if (!isWhitespace(node)) return false
	}

	return count > 0 && count <= MaxJumboEmojis
}
