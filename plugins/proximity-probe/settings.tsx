import Page from '@valenced/components/Page'
import { Design } from '@valenced/discord/design'
import { useMemo } from 'react'
import { ScrollView } from 'react-native'
import { scanNativeModules } from './scan'
import { DefaultSettings } from './shared'
import type { PluginSettingsComponent } from '@valenced/plugins/types'
import type { ComponentProps } from 'react'
import type { Settings } from './shared'

const { TableRowGroup, TableSwitchRow, Text } = Design

type Props = ComponentProps<PluginSettingsComponent<{ jsonStorage: Settings }>>

export default function SettingsComponent({
	api: { jsonStorage: storage },
}: Props) {
	const settings = { ...DefaultSettings, ...storage.use() }
	const scan = useMemo(() => scanNativeModules(), [])
	const relevant = Object.entries(scan.relevant)

	return (
		<ScrollView>
			<Page>
				<Text variant="body-md/normal" style={{ marginBottom: 12 }}>
					Lists the native modules that could control the proximity sensor or
					the screen during calls. Send the list below when asking for help.
				</Text>

				<TableRowGroup title="Experimental">
					<TableSwitchRow
						label="Patch proximity methods"
						subLabel="No-ops native methods whose name contains proximity. Needs a reload."
						value={settings.enabled}
						onValueChange={(value: boolean) => storage.set({ enabled: value })}
					/>
				</TableRowGroup>

				<TableRowGroup title={`Candidates (${relevant.length})`}>
					{relevant.length ? (
						relevant.map(([module, methods]) => (
							<Text key={module} variant="body-sm/normal">
								{module}: {methods.join(', ')}
							</Text>
						))
					) : (
						<Text variant="body-sm/normal">
							Nothing matched. No native module looks proximity related.
						</Text>
					)}
				</TableRowGroup>

				<TableRowGroup title={`All native modules (${scan.all.length})`}>
					<Text variant="body-sm/normal">{scan.all.join(', ')}</Text>
				</TableRowGroup>
			</Page>
		</ScrollView>
	)
}
