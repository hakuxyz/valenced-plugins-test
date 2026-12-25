import Page from '@valenced/components/Page'
import { Design } from '@valenced/discord/design'
import { ScrollView } from 'react-native'
import { DefaultSettings, mergeSettings } from './shared'
import type { PluginSettingsComponent } from '@valenced/plugins/types'
import type { ComponentProps } from 'react'
import type { Settings } from './shared'

const { TableRowGroup, TableRadioGroup, TableRadioRow, Text } = Design

type Props = ComponentProps<PluginSettingsComponent<{ jsonStorage: Settings }>>

export default function SettingsComponent({
	api: { jsonStorage: storage },
}: Props) {
	const settings = mergeSettings(storage.use())

	return (
		<ScrollView>
			<Page>
				<Text variant="body-md/normal" style={{ marginBottom: 12 }}>
					Prevent accidental calls by asking for confirmation or blocking call
					actions.
				</Text>

				<TableRowGroup title="Call button behavior">
					<TableRadioGroup
						title="Mode"
						value={settings.mode}
						onChange={(value: string) =>
							storage.set({ mode: value as Settings['mode'] })
						}
					>
						<TableRadioRow
							label="Ask before calling"
							subLabel="Show a confirmation popup before starting a call."
							value="confirm"
						/>
						<TableRadioRow
							label="Block calls"
							subLabel="Ignore call button presses."
							value="block"
						/>
						<TableRadioRow
							label="Off"
							subLabel="Use Discord's normal call behavior."
							value="off"
						/>
					</TableRadioGroup>
				</TableRowGroup>

				<Text variant="body-sm/normal" style={{ opacity: 0.6, marginTop: 12 }}>
					Changes apply immediately. If a Discord update changes call internals,
					the plugin will report it in debug logs instead of starting a call.
				</Text>
			</Page>
		</ScrollView>
	)
}
