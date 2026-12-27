import Page from '@valenced/components/Page'
import { ToastActionCreators } from '@valenced/discord/actions'
import { Design } from '@valenced/discord/design'
import { useCallback, useEffect, useState } from 'react'
import { ScrollView } from 'react-native'
import { collectMissed, jumpToChannel } from './data'
import { mergeSettings } from './shared'
import type { PluginSettingsComponent } from '@valenced/plugins/types'
import type { ComponentProps } from 'react'
import type { MissedItem } from './data'
import type { Settings } from './shared'

const { TableRowGroup, TableRow, TableSwitchRow, Text } = Design

type Props = ComponentProps<PluginSettingsComponent<{ jsonStorage: Settings }>>

export default function SettingsComponent({
	api: { jsonStorage: storage },
}: Props) {
	const settings = mergeSettings(storage.use())
	const [items, setItems] = useState<MissedItem[]>([])
	const [status, setStatus] = useState('Loading...')

	const refresh = useCallback(() => {
		try {
			const next = collectMissed(settings)
			setItems(next)
			setStatus(
				next.length ? `${next.length} channels` : 'Nothing missed right now',
			)
		} catch {
			setStatus('Could not read unread state')
			setItems([])
		}
	}, [settings.showMentionsOnly, settings.showUnreads])

	useEffect(() => {
		refresh()
	}, [refresh])

	return (
		<ScrollView>
			<Page>
				<Text variant="body-md/normal" style={{ marginBottom: 12 }}>
					A quick catch-up list: channels with mentions or unread messages.
				</Text>

				<TableRowGroup title="Filters">
					<TableSwitchRow
						label="Show unread channels"
						subLabel="Include channels that are unread even without mentions."
						value={settings.showUnreads}
						onValueChange={(value: boolean) =>
							storage.set({ showUnreads: value })
						}
					/>
					<TableSwitchRow
						label="Mentions only"
						subLabel="Only show channels where you were mentioned."
						value={settings.showMentionsOnly}
						onValueChange={(value: boolean) =>
							storage.set({ showMentionsOnly: value })
						}
					/>
				</TableRowGroup>

				<TableRowGroup title={`Missed (${status})`}>
					<TableRow
						label="Refresh"
						subLabel="Reload the list"
						onPress={refresh}
					/>
					{items.length === 0 ? (
						<TableRow
							label="No missed channels"
							subLabel="You are all caught up."
						/>
					) : (
						items.slice(0, 80).map(item => (
							<TableRow
								key={`${item.guildId}:${item.channelId}`}
								label={`#${item.channelName}`}
								subLabel={`${item.guildName}${item.mentions > 0 ? ` · ${item.mentions} mention${item.mentions === 1 ? '' : 's'}` : item.unread ? ' · unread' : ''}`}
								onPress={() => {
									if (!jumpToChannel(item.guildId, item.channelId))
										ToastActionCreators.open('ICYMI_JUMP_FAILED', {
											text: 'Could not open that channel.',
											variant: 'critical',
										})
								}}
							/>
						))
					)}
				</TableRowGroup>

				<Text variant="body-sm/normal" style={{ opacity: 0.6, marginTop: 12 }}>
					Tap a channel to try opening it. If jump is unavailable on this build,
					the list still works as an overview.
				</Text>
			</Page>
		</ScrollView>
	)
}
