import Page from '@valenced/components/Page'
import { AlertActionCreators, ToastActionCreators } from '@valenced/discord/actions'
import { Design } from '@valenced/discord/design'
import { BundleUpdaterManager } from '@valenced/discord/native'
import { useMemo, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { clearLogs, importFont, logError, removeFont } from './store'
import type { LogEntry, Storage } from './shared'

const {
	AlertActionButton,
	AlertModal,
	Button,
	ContextMenu,
	TableRow,
	TableRowGroup,
	Text,
	TextInput,
} = Design

function fmtTime(ts: number) {
	try {
		return new Date(ts).toLocaleString()
	} catch {
		return String(ts)
	}
}

function reloadApp() {
	try {
		BundleUpdaterManager.reload()
	} catch (e) {
		ToastActionCreators.open('font-importer-reload-error', {
			text: `Reload failed: ${String(e)}`,
		})
	}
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
	const [fontUrl, setFontUrl] = useState('')
	const [busy, setBusy] = useState(false)
	const [showLogs, setShowLogs] = useState(false)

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
			await importFont({ source: value })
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

	async function onRemove(id: string, fontName: string) {
		try {
			await removeFont(id)
		} catch (e) {
			const message = e instanceof Error ? e.message : String(e)
			await logError(message)
			ToastActionCreators.open(`font-importer-remove-error-${id}`, {
				text: `Remove failed: ${message}`,
			})
		}
	}

	function openRemoveConfirm(id: string, fontName: string) {
		const key = `font-importer-remove-${id}`
		AlertActionCreators.openAlert(
			key,
			<AlertModal
				title="Remove font"
				content={
					<Text variant="body-md/medium" color="text-default">
						{`Remove ${fontName}?`}
					</Text>
				}
				actions={
					<>
						<AlertActionButton
							variant="destructive"
							text="Remove"
							onPress={() => {
								AlertActionCreators.dismissAlert(key)
								void onRemove(id, fontName)
							}}
						/>
						<AlertActionButton
							variant="secondary"
							text="Cancel"
							onPress={() => AlertActionCreators.dismissAlert(key)}
						/>
					</>
				}
			/>,
		)
	}

	return (
		<ScrollView keyboardShouldPersistTaps="handled">
			<Page>
				<Text variant="body-md/normal" style={{ marginBottom: 12 }}>
					Import fonts from a .ttf/.otf URL or a .json font pack URL.
				</Text>

				<TableRowGroup title="Logs">
					<TableRow
						label={`Logs - ${logs.length}`}
						subLabel={showLogs ? 'Hide log entries' : 'Show log entries'}
						onPress={() => setShowLogs(v => !v)}
						trailing={<Text variant="body-sm/medium">{showLogs ? '▲' : '▼'}</Text>}
					/>
					{showLogs ? (
						<View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 10 }}>
							<Button text="Clear logs" onPress={() => clearLogs().catch(() => {})} />
							{logs.slice(0, 30).map((entry: LogEntry) => (
								<TableRow
									key={entry.id}
									label={`${entry.level === 'error' ? 'Error' : 'Info'}: ${entry.message}`}
									subLabel={fmtTime(entry.at)}
								/>
							))}
						</View>
					) : null}
				</TableRowGroup>

				<View style={{ height: 12 }} />

				<TableRowGroup title="Import font URL">
					<View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 10 }}>
						<TextInput
							label="Font or manifest URL"
							placeholder="https://example.com/font.ttf or font-pack.json"
							value={fontUrl}
							onChange={setFontUrl}
						/>
						<Button
							text={busy ? 'Importing...' : 'Import font'}
							onPress={onImportFont}
							disabled={busy}
						/>
						<Text variant="body-sm/normal" color="text-muted" style={{ opacity: 0.7 }}>
							Imports are unstable and can cause issues or crashes, for example after a reload.
							If something breaks, check Logs and reload the app.
						</Text>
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
							<ContextMenu
								key={font.id}
								title={font.name}
								triggerOnLongPress
								items={[
									{
										label: 'Reload',
										action: () => reloadApp(),
									},
									{
										label: 'Remove',
										variant: 'destructive',
										action: () => openRemoveConfirm(font.id, font.name),
									},
								]}
							>
								{props => (
									<TableRow
										{...(props as any)}
										label={font.name}
										subLabel={`${font.source}\n${fmtTime(font.createdAt)}`}
									/>
								)}
							</ContextMenu>
						))
					)}
				</TableRowGroup>
			</Page>
		</ScrollView>
	)
}
