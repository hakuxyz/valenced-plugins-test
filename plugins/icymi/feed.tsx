import { getAssetIdByName } from '@valenced/assets'
import Page from '@valenced/components/Page'
import {
	ActionSheetActionCreators,
	ToastActionCreators,
} from '@valenced/discord/actions'
import { Tokens } from '@valenced/discord/common/tokens'
import { Design } from '@valenced/discord/design'
import { RootNavigationRef } from '@valenced/discord/modules/main_tabs_v2'
import { Clipboard } from '@valenced/externals/react-native-clipboard'
import { useCallback, useEffect, useState } from 'react'
import {
	Image,
	RefreshControl,
	ScrollView,
	StyleSheet,
	View,
} from 'react-native'
import { collectMissed, formatAge, jumpToChannel } from './data'
import { ServersRoute } from './routes'
import { currentSettings } from './shared'
import type { MissedItem } from './data'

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
	row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
	meta: { flex: 1 },
	message: { marginTop: -4 },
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
			</View>
		</ActionSheet>
	)
}

/** The feed is a mount-time snapshot; reopening the screen picks up new state. */
export default function FeedScreen() {
	const settings = currentSettings()
	const [items, setItems] = useState<MissedItem[]>([])
	const [failed, setFailed] = useState(false)

	const refresh = useCallback(() => {
		try {
			setItems(collectMissed(settings))
			setFailed(false)
		} catch {
			setItems([])
			setFailed(true)
		}
	}, [settings.showMentionsOnly, settings.showUnreads])

	useEffect(() => {
		refresh()
	}, [refresh])

	const infoIcon = iconId('InfoIcon', 'HelpIcon', 'InfoCircleIcon')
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
	const message = item.lastMessage
	// read tokens here instead of at module load: a cold start must not throw
	const colors = Tokens.default.colors
	return (
		<Card style={styles.card}>
			<View style={styles.row}>
				<GuildAvatar item={item} />
				<View style={styles.meta}>
					<Text variant="body-md/semibold" numberOfLines={1}>
						{item.guildName}
					</Text>
				</View>
				<Text variant="body-sm/normal" style={{ color: colors.TEXT_MUTED }}>
					{message ? formatAge(message.ageMs) : `#${item.channelName}`}
				</Text>
			</View>

			{message ? (
				<>
					<Text variant="body-sm/normal" style={{ color: colors.TEXT_MUTED }}>
						<Text
							variant="body-sm/semibold"
							style={{ color: colors.TEXT_BRAND }}
						>
							{message.author}
						</Text>
						{item.mentions > 0
							? ' sent a message you were mentioned in:'
							: message.reactions >= 3
								? ' sent a popular message:'
								: ' sent the latest message:'}
					</Text>
					<Text
						variant="body-md/normal"
						style={styles.message}
						numberOfLines={4}
					>
						{message.content}
					</Text>
				</>
			) : (
				<Text variant="body-sm/normal" style={{ color: colors.TEXT_MUTED }}>
					{item.mentions > 0
						? `${item.mentions} mention${item.mentions === 1 ? '' : 's'}`
						: 'unread'}
				</Text>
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
