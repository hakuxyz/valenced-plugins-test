import Page from '@valenced/components/Page'
import { Design } from '@valenced/discord/design'
import { ScrollView } from 'react-native'
import {
	DefaultSettings,
	LENS_SIZES,
	mergeSettings,
	ZOOM_LEVELS,
} from './shared'
import type { PluginSettingsComponent } from '@valenced/plugins/types'
import type { ComponentProps } from 'react'
import type { Settings } from './shared'

const { TableRowGroup, TableSwitchRow, TableRadioGroup, TableRadioRow, Text } =
	Design

type Props = ComponentProps<PluginSettingsComponent<{ jsonStorage: Settings }>>

export default function SettingsComponent({
	api: { jsonStorage: storage },
}: Props) {
	const settings = mergeSettings(storage.use())

	return (
		<ScrollView>
			<Page>
				<Text variant="body-md/normal" style={{ marginBottom: 12 }}>
					Hold an image or GIF in the media viewer to show a zoomed loupe. Move
					your finger or pointer to pan the magnified area.
				</Text>

				<TableRowGroup title="General">
					<TableSwitchRow
						label="Enable Image Zoom Lens"
						subLabel="Turn the hold-to-zoom loupe on or off."
						value={settings.enabled}
						onValueChange={(value: boolean) => storage.set({ enabled: value })}
					/>
				</TableRowGroup>

				<TableRowGroup title="Zoom">
					<TableRadioGroup
						title="Zoom level"
						value={settings.zoom}
						onChange={(value: number) =>
							storage.set({ zoom: value as Settings['zoom'] })
						}
					>
						{ZOOM_LEVELS.map(level => (
							<TableRadioRow key={level} label={`${level}x`} value={level} />
						))}
					</TableRadioGroup>
				</TableRowGroup>

				<TableRowGroup title="Loupe">
					<TableRadioGroup
						title="Loupe size"
						value={settings.lensSize}
						onChange={(value: number) =>
							storage.set({ lensSize: value as Settings['lensSize'] })
						}
					>
						{LENS_SIZES.map(size => (
							<TableRadioRow
								key={size}
								label={
									size === 140 ? 'Small' : size === 200 ? 'Medium' : 'Large'
								}
								value={size}
							/>
						))}
					</TableRadioGroup>
				</TableRowGroup>

				<Text variant="body-sm/normal" style={{ opacity: 0.6, marginTop: 12 }}>
					While the loupe is active, swipe-to-close is blocked so the viewer
					does not close by accident. Release to hide the loupe.
				</Text>
			</Page>
		</ScrollView>
	)
}
