import { getAssetIdByName } from '@valenced/assets'
import Page from '@valenced/components/Page'
import {
	ActionSheetActionCreators,
	ToastActionCreators,
} from '@valenced/discord/actions'
import { Tokens } from '@valenced/discord/common/tokens'
import { Design } from '@valenced/discord/design'
import { RootNavigationRef } from '@valenced/discord/modules/main_tabs_v2'
import { getModuleWithImportedPath } from '@valenced/discord/utils/modules/finders'
import { Clipboard } from '@valenced/externals/react-native-clipboard'
import {
	Component,
	createElement,
	Fragment,
	useCallback,
	useEffect,
	useRef,
	useState,
} from 'react'
import {
	Image,
	RefreshControl,
	ScrollView,
	StyleSheet,
	View,
} from 'react-native'
import {
	collectMissed,
	formatAge,
	hydrateItem,
	jumpToChannel,
	reactionTotal,
} from './data'
import { emojiUrl, renderMarkdown } from './markdown'
import { ServersRoute } from './routes'
import { currentSettings } from './shared'
import type { ReactNode } from 'react'
import type { ImageRef, MissedItem, MissedMessage, Reaction } from './data'

const { ActionSheet, BottomSheetTitleHeader, Button, Card, IconButton, Text } =
	Design

/** resolved on render: an import-time lookup can take the whole plugin down (see 1.1.1) */
function iconId(...names: string[]) {
	for (const name of names) {
		const id = getAssetIdByName(name)
		if (id != null) return id
	}
	return undefined
}

const styles = StyleSheet.create({
	root: { padding: 16, gap: 12 },
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'flex-end',
		gap: 8,
	},
	hint: { opacity: 0.6, marginTop: 8 },
	card: { gap: 10 },
	// a quiet surface behind the message text keeps long recaps readable
	blocks: {
		backgroundColor: 'rgba(128,128,128,0.10)',
		borderRadius: 10,
		padding: 10,
		gap: 10,
	},
	row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
	meta: { flex: 1 },
	message: { marginTop: -4, lineHeight: 22 },
	divider: { height: 1, backgroundColor: 'rgba(128,128,128,0.25)' },
	images: { flexDirection: 'row', gap: 6 },
	image: { flex: 1, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.25)' },
	imageFrame: { flex: 1, position: 'relative' },
	imageMore: {
		position: 'absolute',
		right: 6,
		bottom: 6,
		backgroundColor: 'rgba(0,0,0,0.72)',
		borderRadius: 10,
		paddingHorizontal: 8,
		paddingVertical: 2,
	},
	imageMoreText: { color: '#ffffff' },
	reactions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
	reaction: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		backgroundColor: 'rgba(128,128,128,0.16)',
		borderRadius: 12,
		paddingHorizontal: 8,
		paddingVertical: 4,
	},
	reactionEmoji: { width: 18, height: 18 },
	actions: { flexDirection: 'row', gap: 8 },
	action: { flex: 1 },
	avatar: { width: 40, height: 40, borderRadius: 20 },
	avatarFallback: {
		width: 40,
		height: 40,
		borderRadius: 20,
		alignItems: 'center',
		justifyContent: 'center',
	},
	sheet: { paddingHorizontal: 16, paddingBottom: 16, gap: 8 },
})

/** same path valenced's own navigation takes: the route lives in this stack */
function openFilters() {
	const navigation = RootNavigationRef.getRootNavigationRef()
	if (navigation == null) return
	const go = () => navigation.navigate('settings', { screen: ServersRoute })
	if (navigation.isReady()) go()
	else
		navigation.addListener('ready', function self() {
			go()
			navigation.removeListener('ready', self)
		})
}

function openInfo() {
	ActionSheetActionCreators.openLazy(
		Promise.resolve({ default: IcymiInfoSheet }),
		'IcymiInfoSheet',
		{},
	)
}

function IcymiInfoSheet() {
	// tokens are read when the sheet renders, never at module load
	const colors = Tokens.default.colors
	return (
		<ActionSheet>
			<BottomSheetTitleHeader title="ICYMI" />
			<View style={styles.sheet}>
				<Text variant="body-md/normal">
					{`A recap of what you missed: mentions and unread channels, read straight from this device.`}
				</Text>
				<Text variant="body-sm/normal" style={{ color: colors.TEXT_MUTED }}>
					Nothing is sent anywhere and no server sees this.
				</Text>
				<EmojiProbe />
			</View>
		</ActionSheet>
	)
}

/** temporary: dumps discord's emoji component source and a test render */
function EmojiProbe() {
	const [info, setInfo] = useState('looking up Emoji.tsx')
	const [Emoji, setEmoji] = useState<any>(null)
	useEffect(() => {
		let alive = true
		let off: (() => void) | undefined
		try {
			off = getModuleWithImportedPath<any>(
				'modules/emojis/native/Emoji.tsx',
				module => {
					if (!alive) return
					const fn = module?.default ?? module?.Emoji
					setEmoji(() => fn)
					setInfo(
						fn
							? `type=${typeof fn} keys=${Object.keys(fn).join(',')} src=${String(fn).slice(0, 1200)}`
							: `module keys=${Object.keys(module ?? {}).join(',')}`,
					)
					off?.()
				},
			)
		} catch (error) {
			setInfo(`lookup failed: ${String(error)}`)
		}
		return () => {
			alive = false
			off?.()
		}
	}, [])
	return (
		<>
			<Text variant="body-sm/normal" style={{ color: '#ff8080' }}>
				{info}
			</Text>
			{Emoji != null && (
				<ProbeBoundary>
					{createElement(Emoji, {
						emojiName: '😀',
						emojiId: null,
						animate: true,
						size: 16,
					})}
					{createElement(Emoji, {
						emojiName: 'Pepega',
						emojiId: '4177198342993937',
						animate: false,
						size: 16,
					})}
				</ProbeBoundary>
			)}
		</>
	)
}

class ProbeBoundary extends Component<
	{ children?: ReactNode },
	{ error?: unknown }
> {
	// react leaves state null until the first error arrives
	state: { error?: unknown } = {}
	static getDerivedStateFromError(error: unknown) {
		return { error }
	}
	render() {
		if (this.state?.error !== undefined)
			return (
				<Text variant="body-sm/normal" style={{ color: '#ff8080' }}>
					{`render failed: ${String(this.state.error)}`}
				</Text>
			)
		return this.props.children ?? null
	}
}

/** The feed is a mount-time snapshot; reopening the screen picks up new state. */
export default function FeedScreen() {
	const settings = currentSettings()
	const [items, setItems] = useState<MissedItem[]>([])
	const [failed, setFailed] = useState(false)
	// read counter, doubles as proof of which build is actually running
	const [progress, setProgress] = useState<{
		done: number
		total: number
		filled: number
		error?: string
	} | null>(null)

	// bumped on every refresh and on unmount, so stale workers stop updating
	const runRef = useRef(0)

	const refresh = useCallback(() => {
		const run = ++runRef.current
		try {
			const found = collectMissed(settings)
			setItems(found)
			setFailed(false)
			// only the cards on screen get fetched: discord rate limits this endpoint
			const queue = found
				.slice(0, 60)
				.filter(
					item =>
						!item.lastMessage || (item.mentions > 0 && !item.mentionMessages),
				)
			setProgress({ done: 0, total: queue.length, filled: 0 })
			let next = 0
			let stopped = false
			const worker = async () => {
				while (!stopped && run === runRef.current && next < queue.length) {
					const item = queue[next++]
					try {
						const fresh = await hydrateItem(item)
						if (run !== runRef.current) continue
						setProgress(p =>
							p
								? { ...p, done: p.done + 1, filled: p.filled + (fresh ? 1 : 0) }
								: p,
						)
						if (!fresh) continue
						setItems(prev =>
							prev.map(p => (p.channelId === fresh.channelId ? fresh : p)),
						)
					} catch (error) {
						const message = String((error as Error)?.message ?? error)
						// discord says stop, hammering only makes it worse
						if (message.includes('429')) stopped = true
						if (run === runRef.current)
							setProgress(p =>
								p ? { ...p, done: p.done + 1, error: p.error ?? message } : p,
							)
					}
				}
			}
			void Promise.all([worker(), worker()])
		} catch {
			setItems([])
			setFailed(true)
		}
	}, [settings.showMentionsOnly, settings.showUnreads])

	useEffect(() => {
		refresh()
		return () => {
			runRef.current++
		}
	}, [refresh])

	const infoIcon = iconId('CircleInformationIcon', 'InfoIcon', 'HelpIcon')
	const filterIcon = iconId('FiltersHorizontalIcon')

	return (
		<ScrollView
			refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}
		>
			<Page>
				<View style={styles.root}>
					<View style={styles.header}>
						{infoIcon !== undefined && (
							<IconButton
								accessibilityLabel="About ICYMI"
								size="sm"
								variant="tertiary"
								icon={infoIcon}
								onPress={openInfo}
							/>
						)}
						{filterIcon !== undefined && (
							<IconButton
								accessibilityLabel="Filters"
								size="sm"
								variant="tertiary"
								icon={filterIcon}
								onPress={openFilters}
							/>
						)}
					</View>

					{/* the counter is a dev aid, it stays out of the way once the feed settles */}
					{progress !== null &&
						(progress.done < progress.total ||
							progress.error !== undefined) && (
							<Text variant="body-sm/normal" style={styles.hint}>
								{`read ${progress.done} of ${progress.total} channels · ${progress.filled} with text${
									progress.error ? ` · ${progress.error}` : ''
								}`}
							</Text>
						)}

					{failed ? (
						<Text variant="body-md/normal" style={styles.hint}>
							Could not read unread state.
						</Text>
					) : items.length === 0 ? (
						<Text variant="body-md/normal" style={styles.hint}>
							You are all caught up.
						</Text>
					) : (
						items
							.slice(0, 60)
							.map(item => (
								<FeedCard
									key={`${item.guildId}:${item.channelId}`}
									item={item}
								/>
							))
					)}
				</View>
			</Page>
		</ScrollView>
	)
}

function FeedCard({ item }: { item: MissedItem }) {
	// read tokens here instead of at module load: a cold start must not throw
	const colors = Tokens.default.colors
	// mentions ship with their own messages, so the card shows where it happened
	const blocks: { message: MissedMessage; tail: string }[] = item
		.mentionMessages?.length
		? item.mentionMessages.map(message => ({
				message,
				tail: ' mentioned you:',
			}))
		: item.lastMessage
			? [
					{
						message: item.lastMessage,
						tail:
							item.mentions > 0
								? ' sent a message you were mentioned in:'
								: reactionTotal(item.lastMessage.reactions) >= 3
									? ' sent a popular message:'
									: ' sent the latest message:',
					},
				]
			: []
	return (
		<Card style={styles.card}>
			<View style={styles.row}>
				<GuildAvatar item={item} />
				<View style={styles.meta}>
					<Text variant="body-md/semibold" numberOfLines={1}>
						{item.guildName}
					</Text>
					<Text
						variant="body-sm/normal"
						numberOfLines={1}
						style={{ color: colors.TEXT_MUTED }}
					>
						{`#${item.channelName}`}
					</Text>
				</View>
				{blocks[0] && (
					<Text variant="body-sm/normal" style={{ color: colors.TEXT_MUTED }}>
						{formatAge(blocks[0].message.ageMs)}
					</Text>
				)}
			</View>

			{blocks.length === 0 ? (
				<Text variant="body-sm/normal" style={{ color: colors.TEXT_MUTED }}>
					{item.mentions > 0
						? `${item.mentions} mention${item.mentions === 1 ? '' : 's'}`
						: 'unread'}
				</Text>
			) : (
				<View style={styles.blocks}>
					{blocks.map((block, index) => (
						<Fragment key={`${block.message.ageMs}:${index}`}>
							{index > 0 && <View style={styles.divider} />}
							<MessageBlock message={block.message} tail={block.tail} />
						</Fragment>
					))}
					{item.mentions > blocks.length && (
						<Text variant="body-sm/normal" style={{ color: colors.TEXT_MUTED }}>
							{`Showing ${blocks.length} of ${item.mentions} mentions in this channel.`}
						</Text>
					)}
				</View>
			)}

			<View style={styles.actions}>
				<Button
					text="Jump"
					variant="secondary"
					style={styles.action}
					onPress={() => {
						if (!jumpToChannel(item.guildId, item.channelId))
							ToastActionCreators.open('ICYMI_JUMP_FAILED', {
								text: 'Could not open that channel.',
								variant: 'critical',
							})
					}}
				/>
				<Button
					text="Copy link"
					variant="secondary"
					style={styles.action}
					onPress={() =>
						Clipboard.setString(
							`https://discord.com/channels/${item.guildId}/${item.channelId}`,
						)
					}
				/>
			</View>
		</Card>
	)
}

function MessageBlock({
	message,
	tail,
}: {
	message: MissedMessage
	tail: string
}) {
	const colors = Tokens.default.colors
	return (
		<>
			<Text variant="body-sm/normal" style={{ color: colors.TEXT_MUTED }}>
				<Text variant="body-sm/semibold" style={{ color: colors.TEXT_BRAND }}>
					{message.author}
				</Text>
				{tail}
			</Text>
			{message.content !== '' && (
				<Text variant="body-md/normal" style={styles.message} numberOfLines={6}>
					{renderMarkdown(message.content)}
				</Text>
			)}
			<MessageImages images={message.images} />
			<Reactions reactions={message.reactions} />
		</>
	)
}

/** emoji pills with counts, the way the original cards showed them */
function Reactions({ reactions }: { reactions: Reaction[] }) {
	if (reactions.length === 0) return null
	return (
		<View style={styles.reactions}>
			{reactions.slice(0, 6).map(reaction => (
				<View key={reaction.id ?? reaction.emoji} style={styles.reaction}>
					{reaction.id != null ? (
						<Image
							source={{ uri: emojiUrl(reaction.animated, reaction.id) }}
							style={styles.reactionEmoji}
							alt=""
						/>
					) : (
						<Text variant="body-sm/normal">{reaction.emoji}</Text>
					)}
					<Text variant="body-sm/semibold">{reaction.count}</Text>
				</View>
			))}
		</View>
	)
}

/** attachments sit under the text like the original cards did */
function MessageImages({ images }: { images: ImageRef[] }) {
	if (images.length === 0) return null
	// a long strip of attachments would push the card off screen
	const shown = images.slice(0, 4)
	const extra = images.length - shown.length
	const height = shown.length === 1 ? 200 : 120
	return (
		<View style={styles.images}>
			{shown.map((image, index) => (
				<View key={image.url} style={styles.imageFrame}>
					<Image
						source={{ uri: image.url }}
						style={[styles.image, { height }]}
						resizeMode="contain"
						alt=""
					/>
					{extra > 0 && index === shown.length - 1 && (
						<View style={styles.imageMore}>
							<Text variant="body-sm/semibold" style={styles.imageMoreText}>
								{`+${extra}`}
							</Text>
						</View>
					)}
				</View>
			))}
		</View>
	)
}

function GuildAvatar({ item }: { item: MissedItem }) {
	if (item.guildIcon)
		return (
			<Image source={{ uri: item.guildIcon }} style={styles.avatar} alt="" />
		)
	return (
		<View
			style={[
				styles.avatarFallback,
				{ backgroundColor: Tokens.default.colors.BACKGROUND_FLOATING },
			]}
		>
			<Text variant="body-md/semibold">
				{item.guildName.slice(0, 1).toUpperCase()}
			</Text>
		</View>
	)
}
