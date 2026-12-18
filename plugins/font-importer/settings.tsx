import Page from '@valenced/components/Page'
import { ToastActionCreators } from '@valenced/discord/actions'
import { Design } from '@valenced/discord/design'
import { useMemo, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { importFont, importFontManifest, logError, removeFont } from './store'
import type { LogEntry, Storage } from './shared'

const { Button, TableRow, TableRowGroup, Text, TextInput } = Design

function fmtTime(ts: number) {
	try {
		return new Date(ts).toLocaleString()
	} catch {
		return String(ts)
	}
}

function SmallButton({
	label,
	onPress,
	danger,
}: {
	label: string
	onPress: () => void
	danger?: boolean
}) {
	return (
		<Pressable
			onPress={onPress}
			style={{
				paddingHorizontal: 10,
				paddingVertical: 6,
				borderRadius: 8,
				borderWidth: 1,
				borderColor: danger ? 'rgba(237,66,69,0.5)' : 'rgba(255,255,255,0.16)',
				marginLeft: 8,
			}}
		>
			<Text variant="body-sm/medium" style={danger ? { color: '#ed4245' } : undefined}>
				{label}
			</Text>
		</Pressable>
	)
}

export default function SettingsComponent({ api }: any) {
	const storage = api.jsonStorage
	const data = storage.use() as Storage | undefined
	const fonts = useMemo(
		() =>
			Object.values(data?.fonts ?? {}).sort((a, b) => b.createdAt - a.createdAt),
		[data],
	)
	const logs = data?.logs ?? []
	const [name, setName] = useState('')
	const [fontUrl, setFontUrl] = useState('')
	const [manifestUrl, setManifestUrl] = useState('')
	const [localPath, setLocalPath] = useState('')
	const [localName, setLocalName] = useState('')
	const [showLocal, setShowLocal] = useState(false)
	const [busy, setBusy] = useState(false)
	const [showLogs, setShowLogs] = useState(false)

	async function onImportManifest() {
		const value = manifestUrl.trim()
		if (!value) {
			ToastActionCreators.open('font-importer-missing-manifest', {
				text: 'Enter a manifest URL',
			})
			return
		}

		setBusy(true)
		try {
			await importFontManifest(value)
			setManifestUrl('')
		} catch (e) {
			const message = e instanceof Error ? e.message : String(e)
			await logError(message)
			ToastActionCreators.open('font-importer-manifest-error', {
				text: `Import failed: ${message}`,
			})
		} finally {
			setBusy(false)
		}
	}

	async function onImportFont() {
		const value = fontUrl.trim()
		if (!value) {
			ToastActionCreators.open('font-importer-missing-url', {
				text: 'Enter a font URL',
			})
			return
		}

		setBusy(true)
		try {
			await importFont({ name, source: value })
			setName('')
			setFontUrl('')
		} catch (e) {
			const message = e instanceof Error ? e.message : String(e)
			await logError(message)
			ToastActionCreators.open('font-importer-error', {
				text: `Import failed: ${message}`,
			})
		} finally {
			setBusy(false)
		}
	}

	async function onImportLocal() {
		const value = localPath.trim()
		if (!value) {
			ToastActionCreators.open('font-importer-missing-path', {
				text: 'Pick or enter a local font file path',
			})
			return
		}

		setBusy(true)
		try {
			await importFont({ name: localName, source: value, allowLocal: true })
			setLocalName('')
			setLocalPath('')
			setShowLocal(false)
		} catch (e) {
			const message = e instanceof Error ? e.message : String(e)
			await logError(message)
			ToastActionCreators.open('font-importer-local-error', {
				text: `Import failed: ${message}`,
			})
		} finally {
			setBusy(false)
		}
	}

	async function onRemove(id: string, fontName: string) {
		try {
			await removeFont(id)
			ToastActionCreators.open(`font-importer-remove-${id}`, {
				text: `${fontName} removed. Restart to fully apply changes.`,
			})
		} catch (e) {
			const message = e instanceof Error ? e.message : String(e)
			await logError(message)
			ToastActionCreators.open(`font-importer-remove-error-${id}`, {
				text: `Remove failed: ${message}`,
			})
		}
	}

	return (
		<ScrollView keyboardShouldPersistTaps="handled">
			<Page>
				<Text variant="body-md/normal" style={{ marginBottom: 12 }}>
					Import fonts from a manifest URL or a direct font URL and use them in Themes.
				</Text>

				<TableRowGroup title="Logs">
					<TableRow
						label={`Logs - ${logs.length}`}
						subLabel={showLogs ? 'Hide log entries' : 'Show log entries'}
						onPress={() => setShowLogs(v => !v)}
						trailing={<Text variant="body-sm/medium">{showLogs ? '▲' : '▼'}</Text>}
					/>
					{showLogs
						? logs.slice(0, 30).map((entry: LogEntry) => (
								<TableRow
									key={entry.id}
									label={`${entry.level === 'error' ? 'Error' : 'Info'}: ${entry.message}`}
									subLabel={fmtTime(entry.at)}
								/>
							))
						: null}
				</TableRowGroup>

				<View style={{ height: 12 }} />

				<TableRowGroup title="Import from manifest">
					<View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 10 }}>
						<TextInput
							label="Manifest URL or file path"
							placeholder="https://example.com/font-pack.json or /sdcard/Download/font.json"
							value={manifestUrl}
							onChange={setManifestUrl}
						/>
						<Button
							text={busy ? 'Importing...' : 'Upload from file'}
							onPress={onImportManifest}
							disabled={busy}
						/>
					</View>
				</TableRowGroup>

				<View style={{ height: 12 }} />

				<TableRowGroup title="Upload from file">
					<View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 10 }}>
						<Button
							text={showLocal ? 'Hide file import' : 'Upload from file'}
							onPress={() => setShowLocal(v => !v)}
						/>
						{showLocal ? (
							<>
								<TextInput
									label="Font file path"
									placeholder="/sdcard/Download/MyFont.ttf"
									value={localPath}
									onChange={setLocalPath}
								/>
								<TextInput
									label="Font name"
									placeholder="My Font"
									value={localName}
									onChange={setLocalName}
								/>
								<Button
									text={busy ? 'Importing...' : 'Import selected file'}
									onPress={onImportLocal}
									disabled={busy}
								/>
							</>
						) : null}
					</View>
				</TableRowGroup>

				<View style={{ height: 12 }} />

				<TableRowGroup title="Import font URL">
					<View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 10 }}>
						<TextInput
							label="Font name"
							placeholder="My Font"
							value={name}
							onChange={setName}
						/>
						<TextInput
							label="Font URL"
							placeholder="https://example.com/font.ttf"
							value={fontUrl}
							onChange={setFontUrl}
						/>
						<Button
							text={busy ? 'Importing...' : 'Import font'}
							onPress={onImportFont}
							disabled={busy}
						/>
					</View>
				</TableRowGroup>

				<View style={{ height: 12 }} />

				<TableRowGroup title="Imported fonts">
					{fonts.length === 0 ? (
						<View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
							<Text variant="body-sm/normal" style={{ opacity: 0.7 }}>
								No fonts imported yet.
							</Text>
						</View>
					) : (
						fonts.map(font => (
							<TableRow
								key={font.id}
								label={font.name}
								subLabel={`${font.source}\n${fmtTime(font.createdAt)}`}
								trailing={
									<SmallButton
										label="Remove"
										danger
										onPress={() => onRemove(font.id, font.name)}
									/>
								}
							/>
						))
					)}
				</TableRowGroup>
			</Page>
		</ScrollView>
	)
}
