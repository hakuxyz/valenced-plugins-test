import Page from '@valenced/components/Page'
import { ActionSheetActionCreators } from '@valenced/discord/actions'
import { Design } from '@valenced/discord/design'
import { useEffect, useMemo, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { getGuildName, listChannels } from './data'
import { currentSettings, LEVEL_LABEL, LEVELS, patchSettings } from './shared'
import type { ChannelEntry } from './data'
import type { Level, Settings } from './shared'

const {
	BottomSheet,
	BottomSheetTitleHeader,
	SegmentedControl,
	Stack,
	TableSwitchRow,
	TableRow,
	TableRowGroup,
	Text,
	useSegmentedControlState,
} = Design

const EMOJI: Record<Level, string> = { less: '😐', 'as-is': '🙂', more: '🥰' }

const styles = StyleSheet.create({
	control: { padding: 12 },
	hint: { opacity: 0.6, marginTop: 8 },
	sheet: { paddingHorizontal: 16, paddingBottom: 16 },
})

/** See Less / Good As Is / See More!, the original's three way control */
function LevelControl({
	value,
	onChange,
}: {
	value: Level
	onChange(level: Level): void
}) {
	// built on first render: reading Design at module load throws while startup is still running
	const items = useMemo(
		() =>
			LEVELS.map(id => ({
				id,
				label: LEVEL_LABEL[id],
				icon: <Text variant="body-sm/normal">{EMOJI[id]}</Text>,
			})),
		[],
	)
	const state = useSegmentedControlState({
		items,
		pageWidth: 0,
		defaultIndex: LEVELS.indexOf(value),
		onSetActiveIndex: index => onChange(LEVELS[index]),
		onPageChange: index => onChange(LEVELS[index]),
	})
	return <SegmentedControl state={state} variant="experimental_Large" />
}

function openChannelSheet(
	channel: ChannelEntry,
	guild: string,
	initial: Settings,
	onChange: (patch: Partial<Settings>) => void,
) {
	ActionSheetActionCreators.openLazy(
		Promise.resolve({ default: ChannelSheet }),
		'IcymiChannelSheet',
		{ channel, guild, initial, onChange },
		'stack',
	)
}

function ChannelSheet({
	channel,
	guild,
	initial,
	onChange,
}: {
	channel: ChannelEntry
	guild: string
	initial: Settings
	onChange(patch: Partial<Settings>): void
}) {
	// local mirror, storage writes happen in the screen that opened us
	const [draft, setDraft] = useState<Settings>(initial)
	const update = (patch: Partial<Settings>) => {
		setDraft(prev => ({ ...prev, ...patch }))
		onChange(patch)
	}

	return (
		<BottomSheet
			scrollable
			header={<BottomSheetTitleHeader title={`#${channel.name}`} />}
		>
			<Stack spacing={16} style={styles.sheet}>
				<Text variant="body-sm/normal" style={styles.hint}>
					{guild}
				</Text>
				<Text variant="body-md/semibold">Channel Preferences</Text>
				<Text variant="body-sm/normal">
					{`How much content would you like to see from #${channel.name}?`}
				</Text>
				<LevelControl
					value={draft.channelLevels?.[channel.id] ?? 'as-is'}
					onChange={level =>
						update({
							channelLevels: { ...draft.channelLevels, [channel.id]: level },
						})
					}
				/>
				<TableRowGroup>
					<TableSwitchRow
						label="Show channel content in ICYMI"
						value={draft.channelEnabled?.[channel.id] ?? true}
						onValueChange={value =>
							update({
								channelEnabled: {
									...draft.channelEnabled,
									[channel.id]: value,
								},
							})
						}
					/>
				</TableRowGroup>
				<Text variant="body-sm/normal" style={styles.hint}>
					Turning this off means no content from this channel will be shown.
				</Text>
			</Stack>
		</BottomSheet>
	)
}

interface ServerParams {
	guildId?: string
}

export default function ServerScreen({
	route,
}: {
	route?: { params?: ServerParams }
}) {
	const guildId = String(route?.params?.guildId ?? '')
	const [draft, setDraft] = useState<Settings>(() => currentSettings())
	const [channels, setChannels] = useState<ChannelEntry[]>([])
	const [open, setOpen] = useState(true)

	useEffect(() => {
		try {
			setChannels(listChannels(guildId))
		} catch {
			setChannels([])
		}
	}, [guildId])

	const update = (patch: Partial<Settings>) => {
		setDraft(prev => ({ ...prev, ...patch }))
		patchSettings(patch)
	}

	const guild = getGuildName(guildId)

	return (
		<ScrollView>
			<Page>
				<TableRowGroup
					title="Server Preferences"
					description={`How much content would you like to see from ${guild} overall?`}
				>
					<View style={styles.control}>
						<LevelControl
							value={draft.serverLevels?.[guildId] ?? 'as-is'}
							onChange={level =>
								update({
									serverLevels: { ...draft.serverLevels, [guildId]: level },
								})
							}
						/>
					</View>
				</TableRowGroup>

				<TableRowGroup>
					<TableSwitchRow
						label="Show content in ICYMI"
						value={draft.serverEnabled?.[guildId] ?? true}
						onValueChange={value =>
							update({
								serverEnabled: { ...draft.serverEnabled, [guildId]: value },
							})
						}
					/>
				</TableRowGroup>
				<Text variant="body-sm/normal" style={styles.hint}>
					Turning this off means no content from this server will be shown.
				</Text>

				<TableRowGroup
					title="Channel Preferences"
					description="Adjust how much content you would like to see from each channel."
				>
					<TableRow
						label="Text Channels"
						trailing={<Text variant="body-sm/normal">{open ? '▾' : '▸'}</Text>}
						onPress={() => setOpen(value => !value)}
					/>
					{open &&
						channels.map(channel => {
							const shown = draft.channelEnabled?.[channel.id] ?? true
							const level = draft.channelLevels?.[channel.id] ?? 'as-is'
							return (
								<TableRow
									key={channel.id}
									label={`#${channel.name}`}
									subLabel={shown ? LEVEL_LABEL[level] : 'Hidden'}
									arrow
									onPress={() =>
										openChannelSheet(channel, guild, draft, update)
									}
								/>
							)
						})}
				</TableRowGroup>
			</Page>
		</ScrollView>
	)
}
