import { AlertActionCreators } from '@valenced/discord/actions'
import { Design } from '@valenced/discord/design'
import { BundleUpdaterManager, FileModule } from '@valenced/discord/native'
import { rm } from '@valenced/modules/native/fs'
import { pluginStorageDirFor } from '@valenced/plugins/constants'
import {
	fileNameFromSource,
	fontExtension,
	fontFamilies,
	fontFamiliesFromFiles,
	makeId,
} from './shared'
import type { JsonStorage } from '@valenced/json-storage'
import type { PluginManifest } from '@valenced/plugins/types'
import type { FontEntry, LogEntry, Storage } from './shared'

interface ThemesApi {
	registerGroup(id: string, group: { name: string; description?: string }): void
	registerFontPack(
		groupId: string,
		packId: string,
		pack: {
			name: string
			description?: string
			families: Record<string, any[] | 'system-ui'>
		},
	): void
}

const GroupId = 'custom-fonts'

let storage: JsonStorage<Storage>
let manifest: PluginManifest
let themes: ThemesApi | undefined

export function initFontStore(
	nextStorage: JsonStorage<Storage>,
	nextManifest: PluginManifest,
	nextThemes?: ThemesApi,
) {
	storage = nextStorage
	manifest = nextManifest
	themes = nextThemes

	if (!themes) return

	themes.registerGroup(GroupId, {
		name: 'Imported fonts',
		description: 'Fonts imported with Font Importer',
	})
}

export async function registerStoredFonts() {
	const data = await storage.get()
	for (const entry of Object.values(data.fonts ?? {})) {
		registerFont(entry)
	}
}

function registerFont(entry: FontEntry) {
	if (!themes) return
	themes.registerFontPack(GroupId, entry.id, {
		name: entry.name,
		description: entry.source,
		families: entry.files
			? fontFamiliesFromFiles(entry.files)
			: fontFamilies(entry.file),
	})
}

async function appendLog(entry: LogEntry) {
	const data = await storage.get()
	const logs = [entry, ...(data.logs ?? [])].slice(0, 100)
	await storage.set({ ...data, logs }, true)
}

export async function logInfo(message: string) {
	await appendLog({
		id: makeId(),
		level: 'info',
		message,
		at: Date.now(),
	})
}

export async function logError(message: string) {
	await appendLog({
		id: makeId(),
		level: 'error',
		message,
		at: Date.now(),
	})
}

async function writeBinaryFile(path: string, data: ArrayBuffer) {
	const { DocumentsDirPath } = FileModule.getConstants()
	if (!path.startsWith(`${DocumentsDirPath}/`)) {
		throw new Error(`Path outside documents directory: ${path}`)
	}

	await FileModule.writeFile(
		'documents',
		path.slice(DocumentsDirPath.length + 1),
		toBase64(data),
		'base64',
	)
}

function toBase64(data: ArrayBuffer) {
	const bytes = new Uint8Array(data)
	let binary = ''
	for (let i = 0; i < bytes.length; i += 0x8000) {
		binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
	}
	return btoa(binary)
}

function fontDir() {
	return `${pluginStorageDirFor(manifest.id)}/fonts`
}

function ensureHttpUrl(source: string) {
	const value = source.trim()
	if (!/^https?:\/\//i.test(value)) {
		throw new Error('Only http(s) URLs are supported')
	}
	return value
}

async function downloadSource(source: string) {
	const res = await fetch(source)
	if (!res.ok) throw new Error(`Download failed (${res.status})`)
	return await res.arrayBuffer()
}

const { AlertActionButton, AlertModal, Text } = Design
const ImportAlertKey = 'FontImporterReloadAfterImport'
const RemoveAlertKey = 'FontImporterReloadAfterRemove'

function openRestartAlert(key: string, title: string, body: string) {
	AlertActionCreators.openAlert(
		key,
		<AlertModal
			title={title}
			content={
				<Text variant="body-md/medium" color="text-default">
					{body}
				</Text>
			}
			actions={
				<>
					<AlertActionButton
						variant="destructive"
						text="Reload"
						onPress={() => BundleUpdaterManager.reload()}
					/>
					<AlertActionButton
						variant="secondary"
						text="Not now"
						onPress={() => AlertActionCreators.dismissAlert(key)}
					/>
				</>
			}
		/>,
	)
}

function confirmRestart(name: string) {
	openRestartAlert(
		ImportAlertKey,
		'Reload Required',
		`${name} was imported. Reload to apply it in Themes > Fonts.`,
	)
}

async function importFontFile(source: string) {
	const name =
		fileNameFromSource(source).replace(/\.[^.]+$/, '') || 'Imported Font'
	const id = makeId()
	const dir = `${fontDir()}/${id}`
	const file = `${dir}/font${fontExtension(source)}`
	await logInfo(`Downloading font file: ${name}`)
	const data = await downloadSource(source)
	await logInfo(`Saving font file: ${fileNameFromSource(source)}`)
	await writeBinaryFile(file, data)

	const entry: FontEntry = {
		id,
		name,
		source,
		file,
		createdAt: Date.now(),
	}

	const current = await storage.get()
	await storage.set(
		{
			...current,
			fonts: {
				...(current.fonts ?? {}),
				[id]: entry,
			},
		},
		true,
	)

	registerFont(entry)
	await logInfo(`Imported ${name}`)
	confirmRestart(name)
	return entry
}

async function importFontPack(source: string, manifestJson: any) {
	const pack = manifestJson as { name?: string; main?: Record<string, string> }
	if (!pack || typeof pack !== 'object')
		throw new Error('Manifest is not an object')
	if (typeof pack.name !== 'string' || !pack.name.trim())
		throw new Error('Manifest has no name')
	if (!pack.main || typeof pack.main !== 'object')
		throw new Error('Manifest has no fonts')

	const names = Object.keys(pack.main)
	if (!names.length) throw new Error('Manifest has no fonts')
	await logInfo(`Parsed font manifest: ${pack.name} (${names.length} files)`)

	const id = makeId()
	const dir = `${fontDir()}/${id}`
	const files: Record<string, string> = {}

	await Promise.all(
		names.map(async name => {
			const url = ensureHttpUrl(String(pack.main![name]))
			await logInfo(`Downloading ${name}`)
			const file = `${dir}/${name}${fontExtension(url)}`
			const data = await downloadSource(url)
			await writeBinaryFile(file, data)
			files[name] = file
		}),
	)

	const entry: FontEntry = {
		id,
		name: pack.name.trim(),
		source,
		file: Object.values(files)[0] ?? '',
		files,
		createdAt: Date.now(),
	}

	const current = await storage.get()
	await storage.set(
		{
			...current,
			fonts: {
				...(current.fonts ?? {}),
				[id]: entry,
			},
		},
		true,
	)

	registerFont(entry)
	await logInfo(`Imported ${pack.name.trim()}`)
	confirmRestart(pack.name.trim())
	return entry
}

function normalizeSource(source: string) {
	return source.trim()
}

async function assertNotDuplicate(source: string) {
	const current = await storage.get()
	const existing = Object.values(current.fonts ?? {}).find(
		font => normalizeSource(font.source) === source,
	)
	if (existing) throw new Error(`Font already imported: ${existing.name}`)
}

export async function importFont(input: { source: string }) {
	if (!storage) throw new Error('Plugin is not ready')
	if (!themes) throw new Error('Themes API is not available')

	const source = ensureHttpUrl(normalizeSource(input.source))
	await assertNotDuplicate(source)
	await logInfo(`Parsing URL: ${source}`)

	const lower = source.toLowerCase().split('?')[0].split('#')[0]

	if (lower.endsWith('.json')) {
		await logInfo('Detected JSON font manifest')
		const res = await fetch(source)
		if (!res.ok) throw new Error(`Request failed (${res.status})`)
		const json = await res.json()
		return await importFontPack(source, json)
	}

	if (
		lower.endsWith('.ttf') ||
		lower.endsWith('.otf') ||
		lower.endsWith('.woff') ||
		lower.endsWith('.woff2')
	) {
		await logInfo('Detected font file URL')
		return await importFontFile(source)
	}

	const res = await fetch(source)
	if (!res.ok) throw new Error(`Request failed (${res.status})`)
	const contentType = (res.headers.get('content-type') ?? '').toLowerCase()
	await logInfo(`Fetched URL (${contentType || 'unknown content type'})`)

	if (
		contentType.includes('application/json') ||
		contentType.includes('text/json')
	) {
		const json = await res.json()
		return await importFontPack(source, json)
	}

	const textProbe = contentType.includes('text/') || contentType.includes('xml')
	if (textProbe) {
		const text = await res.text()
		try {
			const json = JSON.parse(text)
			return await importFontPack(source, json)
		} catch {
			throw new Error('URL did not return a font file or font manifest')
		}
	}

	const data = await res.arrayBuffer()
	const bytes = new Uint8Array(data)
	const looksLikeJson = bytes[0] === 123
	if (looksLikeJson) {
		await logInfo('Detected JSON payload')
		const text = new TextDecoder().decode(bytes)
		const json = JSON.parse(text)
		return await importFontPack(source, json)
	}

	await logInfo('Detected binary font payload')
	const name =
		fileNameFromSource(source).replace(/\.[^.]+$/, '') || 'Imported Font'
	const id = makeId()
	const dir = `${fontDir()}/${id}`
	const file = `${dir}/font${fontExtension(source)}`
	await logInfo(`Downloading font: ${name}`)
	await writeBinaryFile(file, data)

	const entry: FontEntry = {
		id,
		name,
		source,
		file,
		createdAt: Date.now(),
	}

	const current = await storage.get()
	await storage.set(
		{
			...current,
			fonts: {
				...(current.fonts ?? {}),
				[id]: entry,
			},
		},
		true,
	)

	registerFont(entry)
	await logInfo(`Imported ${name}`)
	confirmRestart(name)
	return entry
}

export async function clearLogs() {
	if (!storage) throw new Error('Plugin is not ready')
	const current = await storage.get()
	await storage.set({ ...current, logs: [] }, true)
}

export async function removeFont(id: string) {
	if (!storage) throw new Error('Plugin is not ready')
	const current = await storage.get()
	const entry = current.fonts?.[id]
	if (!entry) throw new Error('Font not found')

	const fonts = { ...(current.fonts ?? {}) }
	delete fonts[id]
	await storage.set(
		{
			...current,
			fonts,
			logs: [
				{
					id: makeId(),
					level: 'info' as const,
					message: `Removed ${entry.name}`,
					at: Date.now(),
				},
				...(current.logs ?? []),
			].slice(0, 100),
		},
		true,
	)

	const paths = new Set<string>()
	if (entry.file) paths.add(entry.file)
	for (const file of Object.values(entry.files ?? {})) paths.add(file)
	for (const path of paths) {
		try {
			await rm(path)
		} catch {}
	}
	try {
		await rm(`${fontDir()}/${id}`)
	} catch {}

	openRestartAlert(
		RemoveAlertKey,
		'Reload Required',
		`${entry.name} was removed. Reload to fully apply the change.`,
	)
}
