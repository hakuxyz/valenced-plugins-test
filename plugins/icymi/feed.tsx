import { getAssetIdByName } from '@valenced/assets'
import Page from '@valenced/components/Page'
import { Tokens } from '@valenced/discord/common/tokens'
import { Design } from '@valenced/discord/design'
import { RootNavigationRef } from '@valenced/discord/modules/main_tabs_v2'
import { Clipboard } from '@valenced/externals/react-native-clipboard'
import { useCallback, useEffect, useState } from 'react'
import { Image, ScrollView, StyleSheet, View } from 'react-native'
import { collectMissed, formatAge, tryJumpToChannel } from './data'
import { currentSettings } from './shared'
import type { MissedItem } from './data'

const { Button, Card, IconButton, Text } = Design

const RetryIcon = getAssetIdByName('RetryIcon')
const FiltersIcon = getAssetIdByName('FiltersHorizontalIcon')

const styles = StyleSheet.create({
	root: { padding: 16, gap: 12 },
	header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
	spacer: { flex: 1 },
	hint: { opacity: 0.6, marginTop: 8 },
	card: { gap: 10 },
	row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
	meta: { flex: 1 },
	muted: { color: Tokens.default.colors.TEXT_MUTED },
	highlight: { color: Tokens.default.colors.TEXT_BRAND },
	message: { marginTop: -4 },
	actions: { flexDirection: 'row', gap: 8 },
	action: { flex: 1 },
	avatar: { width: 40, height: 40, borderRadius: 20 },
	avatarFallback: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: Tokens.default.colors.BACKGROUND_FLOATING,
		alignItems: 'center',
		justifyContent: 'center',
	},
})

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

	return (
		<ScrollView>
			<Page>
				<View style={styles.root}>
					<View style={styles.header}>
						<View style={styles.spacer} />
						{FiltersIcon !== undefined && (
							<IconButton
								accessibilityLabel="Filter servers"
								size="sm"
								variant="tertiary"
								icon={FiltersIcon}
								onPress={() =>
									RootNavigationRef.getRootNavigationRef()?.navigate('settings')
								}
							/>
						)}
						{RetryIcon !== undefined && (
							<IconButton
								accessibilityLabel="Refresh"
								size="sm"
								variant="tertiary"
								icon={RetryIcon}
								onPress={refresh}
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
	return (
		<Card style={styles.card}>
			<View style={styles.row}>
				<GuildAvatar item={item} />
				<View style={styles.meta}>
					<Text variant="body-md/semibold" numberOfLines={1}>
						{item.guildName}
					</Text>
					<Text variant="body-sm/normal" style={styles.muted} numberOfLines={1}>
						#{item.channelName}
					</Text>
				</View>
				{message && (
					<Text variant="body-sm/normal" style={styles.muted}>
						{formatAge(message.ageMs)}
					</Text>
				)}
			</View>

			{message ? (
				<>
					<Text variant="body-sm/normal" style={styles.muted}>
						<Text variant="body-sm/semibold" style={styles.highlight}>
							{message.author}
						</Text>
						{item.mentions > 0
							? ' sent a message you were mentioned in:'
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
				<Text variant="body-sm/normal" style={styles.muted}>
					{item.mentions > 0
						? `${item.mentions} mention${item.mentions === 1 ? '' : 's'}`
						: 'unread'}
				</Text>
			)}

			<View style={styles.actions}>
				<Button
					text="Jump"
					variant="primary"
					style={styles.action}
					onPress={() => tryJumpToChannel(item.guildId, item.channelId)}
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
		<View style={styles.avatarFallback}>
			<Text variant="body-md/semibold">
				{item.guildName.slice(0, 1).toUpperCase()}
			</Text>
		</View>
	)
}
