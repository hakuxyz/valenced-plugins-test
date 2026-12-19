import Page from '@valenced/components/Page'
import {
	AlertActionCreators,
	ToastActionCreators,
} from '@valenced/discord/actions'
import { Design } from '@valenced/discord/design'
import { BundleUpdaterManager } from '@valenced/discord/native'
import { useMemo, useState } from 'react'
import { ScrollView } from 'react-native'
import { clearLogs, importFont, logError, removeFont } from './store'
import type { FontEntry, LogEntry, Storage } from './shared'

const {
	AlertActionButton,
	AlertModal,
	Button,
	ContextMenu,
	Stack,
	TableRow,
	TableRowGroup,
	Text,
	TextInput,
} = Design

const DangerColor = '#ed4245'

function fmtTime(ts: number) {
	try {
		return new Date(ts).toLocaleString()
	} catch {
		return String(ts)
	}
}

function fmtLogTime(ts: number) {
	try {
		const date = new Date(ts)
		const time = date.toLocaleTimeString([], {
			hour: '2-digit',
			minute: '2-digit',
		})
		const sameDay = date.toDateString() === new Date().toDateString()
		return sameDay
			? time
			: `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${time}`
	} catch {
		return String(ts)
	}
}

function fontMeta(font: FontEntry) {
	const files = font.files ? Object.keys(font.files).length : 1
	return `${files} ${files === 1 ? 'file' : 'files'} · ${fmtTime(font.createdAt)}`
}

function logSummary(logs: LogEntry[]) {
	if (!logs.length) return 'No entries yet'
	const errors = logs.filter(entry => entry.level === 'error').length
	return `${errors} ${errors === 1 ? 'error' : 'errors'} · ${logs.length} total`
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
			Object.values(data?.fonts ?? {}).sort(
				(a, b) => b.createdAt - a.createdAt,
			),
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

	async function onRemove(id: string) {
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
								void onRemove(id)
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
				<Stack spacing={24}>
					<Stack spacing={4}>
						<Text variant="heading-lg/semibold" color="text-strong">
							Font Importer
						</Text>
						<Text variant="body-sm/normal" color="text-muted">
							Import fonts from a URL and use them in Themes &gt; Fonts.
						</Text>
					</Stack>

					<TableRowGroup title="Activity">
						<TableRow
							label={`Logs - ${logs.length}`}
							subLabel={logSummary(logs)}
							onPress={() => setShowLogs(v => !v)}
							trailing={
								<Text variant="body-sm/medium">{showLogs ? '▲' : '▼'}</Text>
							}
						/>
						{showLogs ? (
							<Stack
								spacing={8}
								style={{
									paddingHorizontal: 16,
									paddingTop: 4,
									paddingBottom: 12,
								}}
							>
								{logs.length ? (
									<Stack
										direction="horizontal"
										justify="space-between"
										align="center"
									>
										<Text variant="body-sm/normal" color="text-muted">
											Newest first
										</Text>
										<Button
											size="sm"
											variant="secondary"
											text="Clear logs"
											onPress={() => clearLogs().catch(() => {})}
										/>
									</Stack>
								) : (
									<Text variant="body-sm/normal" color="text-muted">
										Nothing logged yet. Imports and errors show up here.
									</Text>
								)}
								{logs.slice(0, 30).map(entry => (
									<TableRow
										key={entry.id}
										label={
											<Text
												variant="body-sm/medium"
												color="text-default"
												lineClamp={2}
											>
												{entry.message}
											</Text>
										}
										subLabel={
											<Text
												variant="body-sm/normal"
												color="text-muted"
												style={
													entry.level === 'error'
														? { color: DangerColor }
														: undefined
												}
											>
												{`${entry.level === 'error' ? 'Error' : 'Info'} · ${fmtLogTime(entry.at)}`}
											</Text>
										}
									/>
								))}
							</Stack>
						) : null}
					</TableRowGroup>

					<TableRowGroup title="Import">
						<Stack
							spacing={10}
							style={{ paddingHorizontal: 16, paddingVertical: 12 }}
						>
							<TextInput
								label="Font or manifest URL"
								placeholder="https://example.com/font.ttf or font-pack.json"
								value={fontUrl}
								onChange={setFontUrl}
							/>
							<Button
								text={busy ? 'Importing...' : 'Import font'}
								onPress={onImportFont}
								disabled={busy || !fontUrl.trim()}
							/>
							<Text variant="body-sm/normal" color="text-muted">
								Supports .ttf, .otf, .woff, .woff2 and .json font packs.
							</Text>
							<Text
								variant="body-sm/normal"
								color="text-muted"
								style={{ opacity: 0.7 }}
							>
								Imports are unstable and can cause issues or crashes, for
								example after a reload. If something breaks, check Logs and
								reload the app.
							</Text>
						</Stack>
					</TableRowGroup>

					<TableRowGroup title={`Imported fonts (${fonts.length})`}>
						{fonts.length ? (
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
											label={
												<Text
													variant="body-md/medium"
													color="text-default"
													lineClamp={1}
												>
													{font.name}
												</Text>
											}
											subLabel={
												<Stack spacing={2}>
													<Text
														variant="body-sm/normal"
														color="text-muted"
														lineClamp={1}
														ellipsizeMode="middle"
													>
														{font.source}
													</Text>
													<Text variant="body-sm/normal" color="text-muted">
														{fontMeta(font)}
													</Text>
												</Stack>
											}
										/>
									)}
								</ContextMenu>
							))
						) : (
							<Stack
								spacing={4}
								style={{ paddingHorizontal: 16, paddingVertical: 12 }}
							>
								<Text variant="body-md/medium" color="text-default">
									No fonts imported yet
								</Text>
								<Text variant="body-sm/normal" color="text-muted">
									Paste a font URL above to get started.
								</Text>
							</Stack>
						)}
					</TableRowGroup>
				</Stack>
			</Page>
		</ScrollView>
	)
}
