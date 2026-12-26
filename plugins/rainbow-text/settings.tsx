import Page from '@valenced/components/Page'
import { Design } from '@valenced/discord/design'
import { useEffect, useState } from 'react'
import { ScrollView, View } from 'react-native'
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

function hslToHex(h: number, s: number, l: number): string {
	const a = (s * Math.min(l, 1 - l)) / 100
	const f = (n: number) => {
		const k = (n + h / 30) % 12
		const color = l / 100 - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
		return Math.round(255 * color)
			.toString(16)
			.padStart(2, '0')
	}
	return `#${f(0)}${f(8)}${f(4)}`
}

function Preview({ speed }: { speed: number }) {
	const [tick, setTick] = useState(0)
	useEffect(() => {
		const ms = Math.max(40, Math.round(120 / Math.max(0.25, speed)))
		const timer = setInterval(() => setTick(t => (t + 1) % 360), ms)
		return () => clearInterval(timer)
	}, [speed])

	const sample = 'Rainbow preview text'
	return (
		<View style={{ paddingHorizontal: 16, paddingVertical: 14 }}>
			<Text variant="heading-md/semibold">
				{Array.from(sample).map((ch, i) => {
					const hue = (tick * 18 + i * 28) % 360
					return (
						<Text
							key={i}
							variant="heading-md/semibold"
							style={{ color: hslToHex(hue < 0 ? hue + 360 : hue, 90, 65) }}
						>
							{ch}
						</Text>
					)
				})}
			</Text>
		</View>
	)
}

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

				<TableRowGroup title="Preview">
					<Preview speed={settings.speed} />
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
