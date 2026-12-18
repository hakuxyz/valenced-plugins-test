import { FileModule } from '@valenced/discord/native'
import { rm } from '@valenced/modules/native/fs'
import { pluginStorageDirFor } from '@valenced/plugins/constants'
import { reloadApp } from '@valenced/modules/native/app'
import { Alert } from 'react-native'
import {
	fileNameFromSource,
	fontExtension,
	fontFamilies,
	fontFamiliesFromFiles,
	makeId,
	type FontEntry,
	type LogEntry,
	type Storage,
} from './shared'
import type { JsonStorage } from '@valenced/json-storage'
import type { PluginManifest } from '@valenced/plugins/types'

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

export function initFontStore(nextStorage: JsonStorage<Storage>, nextManifest: PluginManifest, nextThemes?: ThemesApi) {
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
		families: entry.files ? fontFamiliesFromFiles(entry.files) : fontFamilies(entry.file),
	})
}

async function appendLog(entry: LogEntry) {
	const data = await storage.get()
	const logs = [entry, ...(data.logs ?? [])].slice(0, 100)
	await storage.set({ logs })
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

function parseFontPackManifest(json: any) {
	if (!json || typeof json !== 'object') throw new Error('Manifest is not an object')
	if (typeof json.name !== 'string' || !json.name.trim()) throw new Error('Manifest has no name')
	if (!json.main || typeof json.main !== 'object') throw new Error('Manifest has no fonts')
	return json as { name: string; description?: string; main: Record<string, string> }
}

async function downloadSource(source: string) {
	const res = await fetch(source)
	if (!res.ok) throw new Error(`Download failed (${res.status})`)
	return await res.arrayBuffer()
}

async function fetchJson(source: string) {
	let url = source
	if (url.startsWith('/')) url = `file://${url}`
	const res = await fetch(url)
	if (!res.ok) throw new Error(`Request failed (${res.status})`)
	return await res.json()
}

function confirmRestart(name: string) {
	Alert.alert(
		'Font imported',
		`${name} was saved. Restart to apply it in Themes > Fonts.`,
		[
			{ text: 'Later', style: 'cancel' },
			{ text: 'Restart', onPress: reloadApp },
		],
	)
}

export async function importFont(input: { name: string; source: string; allowLocal?: boolean }) {
	if (!storage) throw new Error('Plugin is not ready')
	if (!themes) throw new Error('Themes API is not available')

	const raw = input.source.trim()
	if (!raw) throw new Error('Font URL is required')
	const source = input.allowLocal ? raw : ensureHttpUrl(raw)
	const name = input.name.trim() || fileNameFromSource(source)

	const id = makeId()
	const dir = `${fontDir()}/${id}`
	const file = `${dir}/font${fontExtension(source)}`

	const data = await downloadSource(source)
	await writeBinaryFile(file, data)

	const entry: FontEntry = {
		id,
		name,
		source,
		file,
		createdAt: Date.now(),
	}

	const current = await storage.get()
	await storage.set({
		fonts: {
			...(current.fonts ?? {}),
			[id]: entry,
		},
	})

	registerFont(entry)
	await logInfo(`Imported ${name}`)
	confirmRestart(name)
	return entry
}

export async function importFontManifest(source: string) {
	if (!storage) throw new Error('Plugin is not ready')
	if (!themes) throw new Error('Themes API is not available')

	const url = source.trim()
	if (!url) throw new Error('Manifest URL or file path is required')
	const manifestJson = parseFontPackManifest(await fetchJson(url))
	const id = makeId()
	const dir = `${fontDir()}/${id}`
	const files: Record<string, string> = {}

	await Promise.all(
		Object.entries(manifestJson.main).map(async ([name, fileUrl]) => {
			const file = `${dir}/${name}${fontExtension(fileUrl)}`
			const data = await downloadSource(ensureHttpUrl(fileUrl))
			await writeBinaryFile(file, data)
			files[name] = file
		}),
	)

	const entry: FontEntry = {
		id,
		name: manifestJson.name,
		source: url,
		file: Object.values(files)[0] ?? '',
		files,
		createdAt: Date.now(),
	}

	const current = await storage.get()
	await storage.set({
		fonts: {
			...(current.fonts ?? {}),
			[id]: entry,
		},
	})

	registerFont(entry)
	await logInfo(`Imported ${manifestJson.name}`)
	confirmRestart(manifestJson.name)
	return entry
}

export async function removeFont(id: string) {
	if (!storage) throw new Error('Plugin is not ready')
	const current = await storage.get()
	const entry = current.fonts?.[id]
	const { [id]: _, ...rest } = current.fonts ?? {}
	await storage.set({ fonts: rest })

	const paths = new Set<string>()
	if (entry?.file) paths.add(entry.file)
	for (const file of Object.values(entry?.files ?? {})) paths.add(file)
	for (const path of paths) {
		try {
			await rm(path)
		} catch {}
	}
	try {
		await rm(`${fontDir()}/${id}`)
	} catch {}

	await logInfo(`Removed ${entry?.name ?? id}`)
}
