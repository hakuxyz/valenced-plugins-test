import Page from '@valenced/components/Page'
import { Design } from '@valenced/discord/design'
import { ScrollView } from 'react-native'
import { DefaultSettings, mergeSettings } from './shared'
import type { PluginSettingsComponent } from '@valenced/plugins/types'
import type { ComponentProps } from 'react'
import type { Settings } from './shared'

const { TableRowGroup, TableSwitchRow, TableRadioGroup, TableRadioRow, Text } =
	Design

type Props = ComponentProps<PluginSettingsComponent<{ jsonStorage: Settings }>>

const speeds = [
	{ label: 'Slow', value: 0.5 },
	{ label: 'Normal', value: 1 },
	{ label: 'Fast', value: 2 },
	{ label: 'Very fast', value: 4 },
]

export default function SettingsComponent({
	api: { jsonStorage: storage },
}: Props) {
	const settings = mergeSettings(storage.use())

	return (
		<ScrollView>
			<Page>
				<Text variant="body-md/normal" style={{ marginBottom: 12 }}>
					Makes message text cycle through rainbow colors.
				</Text>

				<TableRowGroup title="General">
					<TableSwitchRow
						label="Enable Rainbow Text"
						subLabel="Turn the rainbow text effect on or off."
						value={settings.enabled}
						onValueChange={(value: boolean) => storage.set({ enabled: value })}
					/>
				</TableRowGroup>

				<TableRowGroup title="Speed">
					<TableRadioGroup
						title="Animation speed"
						value={settings.speed}
						onChange={(value: number) => storage.set({ speed: value })}
					>
						{speeds.map(speed => (
							<TableRadioRow
								key={speed.value}
								label={speed.label}
								value={speed.value}
							/>
						))}
					</TableRadioGroup>
				</TableRowGroup>
			</Page>
		</ScrollView>
	)
}
