export interface FontEntry {
	id: string
	name: string
	source: string
	file: string
	files?: Record<string, string>
	createdAt: number
}

export interface LogEntry {
	id: string
	level: 'info' | 'error'
	message: string
	at: number
}

export interface Storage {
	fonts: Record<string, FontEntry>
	logs: LogEntry[]
}

export const DefaultStorage: Storage = {
	fonts: {},
	logs: [],
}

export function makeId() {
	return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function fontExtension(source: string) {
	const clean = source.toLowerCase().split('?')[0].split('#')[0]
	if (clean.endsWith('.otf')) return '.otf'
	if (clean.endsWith('.woff2')) return '.woff2'
	if (clean.endsWith('.woff')) return '.woff'
	return '.ttf'
}

export function fileNameFromSource(source: string) {
	const clean = source.split('?')[0].split('#')[0]
	const parts = clean.split(/[\\/]/)
	return parts[parts.length - 1] || 'font.ttf'
}

export function fontFamilies(path: string) {
	const variants = (weight: number) => [
		{ path, weight, axes: { wght: weight } },
		{ path, weight, italic: true, axes: { wght: weight } },
	]

	const families: Record<string, any[]> = {}
	for (const [style, weight] of Object.entries({
		Normal: 400,
		Medium: 500,
		Semibold: 600,
		Bold: 700,
		ExtraBold: 800,
	})) {
		families[`ggsans-${style}`] = variants(weight)
		families[`NotoSans-${style}`] = variants(weight)
	}

	families['ggmono-Normal'] = variants(400)
	families['ggmono-Bold'] = variants(700)
	families['SourceCodePro'] = variants(400)
	families['SourceCodePro-Normal'] = variants(400)
	families['SourceCodePro-Bold'] = variants(700)

	return families
}

export function fontFamiliesFromFiles(files: Record<string, string>) {
	const families: Record<string, any[]> = {}
	const weights: Record<string, number> = {
		Normal: 400,
		Medium: 500,
		Semibold: 600,
		SemiBold: 600,
		Bold: 700,
		ExtraBold: 800,
		Black: 900,
	}

	for (const [name, path] of Object.entries(files)) {
		const italic = name.endsWith('Italic') && name !== 'Italic'
		const family = italic ? name.slice(0, -'Italic'.length) : name
		const style = family.slice(family.lastIndexOf('-') + 1)
		const variant = {
			path,
			weight: weights[style] ?? 400,
			italic,
		}
		;(families[family] ??= []).push(variant)
	}

	return families
}
