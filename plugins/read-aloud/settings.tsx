import Page from '@valenced/components/Page'
import { ToastActionCreators } from '@valenced/discord/actions'
import { Design } from '@valenced/discord/design'
import { Clipboard } from '@valenced/externals/react-native-clipboard'
import { NativeModules, ScrollView } from 'react-native'
import { DefaultSettings } from './shared'
import { lastProbe, speak, stopSpeaking } from './speak'
import type { PluginSettingsComponent } from '@valenced/plugins/types'
import type { ComponentProps } from 'react'
import type { Settings } from './shared'

const { Button, TableRadioGroup, TableRadioRow, Text } = Design

type Props = ComponentProps<PluginSettingsComponent<{ jsonStorage: Settings }>>

function toast(text: string): void {
	try {
		ToastActionCreators.open('hakuxyz-read-aloud', { text, duration: 3000 })
	} catch {}
}

export default function SettingsComponent({
	api: { jsonStorage: storage },
}: Props) {
	const settings = { ...DefaultSettings, ...storage.use() }

	const test = async () => {
		toast('Testing voice...')
		const result = await speak('Hello, this is a read aloud test.')
		toast(`Voice: ${result}`)
	}

	// handy when a voice test fails: shows what the app actually ships
	const copyModules = async () => {
		const names = Object.keys(NativeModules ?? {}).sort()
		await Clipboard.setString(names.join('\n'))
		toast(`Copied ${names.length} module names`)
	}

	return (
		<ScrollView>
			<Page>
				<Text variant="body-md/normal" style={{ marginBottom: 12 }}>
					Read incoming messages out loud, like Discord TTS on PC.
				</Text>

				<TableRadioGroup
					title="Read aloud"
					value={settings.mode}
					onChange={mode => storage.set({ mode })}
				>
					<TableRadioRow label="Off" value="off" />
					<TableRadioRow label="All messages" value="all" />
					<TableRadioRow
						label="Only messages that mention me"
						value="mentions"
					/>
				</TableRadioGroup>

				<Button
					text="Test voice"
					variant="primary"
					onPress={() => void test()}
				/>
				<Button text="Stop" variant="secondary" onPress={stopSpeaking} />
				<Button
					text="Copy native module list"
					variant="secondary"
					onPress={() => void copyModules()}
				/>
				<Text variant="body-sm/normal" style={{ opacity: 0.6, marginTop: 12 }}>
					{lastProbe.length
						? `Speech modules: ${lastProbe.join(', ')}`
						: 'No speech module found yet. Copy the module list if the voice test fails.'}
				</Text>
			</Page>
		</ScrollView>
	)
}
