export interface Template {
	id: string
	title: string
	content: string
	pinned: boolean
	createdAt: number
	updatedAt: number
}

export interface TemplateStore {
	templates: Template[]
}

export const DefaultStore: TemplateStore = {
	templates: [],
}

function uid(): string {
	return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function now(): number {
	return Date.now()
}

function clean(text: string): string {
	return text.replace(/\r\n/g, '\n')
}

function norm(text: string): string {
	return text.trim().toLowerCase()
}

export function mergeStore(value?: Partial<TemplateStore> | null): TemplateStore {
	const list = Array.isArray(value?.templates) ? value.templates : []
	const templates: Template[] = []
	for (const item of list) {
		if (!item || typeof item !== 'object') continue
		const content = typeof item.content === 'string' ? clean(item.content) : ''
		if (!content.trim()) continue
		const titleRaw = typeof item.title === 'string' ? item.title.trim() : ''
		const title = titleRaw || content.split('\n')[0].slice(0, 48).trim() || 'Untitled'
		const id = typeof item.id === 'string' && item.id.trim() ? item.id : uid()
		const createdAt = typeof item.createdAt === 'number' ? item.createdAt : now()
		const updatedAt = typeof item.updatedAt === 'number' ? item.updatedAt : createdAt
		templates.push({
			id,
			title,
			content,
			pinned: item.pinned === true,
			createdAt,
			updatedAt,
		})
	}
	return { templates }
}

export function sortTemplates(templates: Template[]): Template[] {
	return [...templates].sort((a, b) => {
		if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
		return b.updatedAt - a.updatedAt
	})
}

export function filterTemplates(templates: Template[], query: string): Template[] {
	const q = norm(query)
	const sorted = sortTemplates(templates)
	if (!q) return sorted
	return sorted.filter(t => {
		return norm(t.title).includes(q) || norm(t.content).includes(q)
	})
}

export function addTemplate(
	store: TemplateStore,
	input: { title: string; content: string },
): TemplateStore {
	const content = clean(input.content)
	if (!content.trim()) return store
	const title = input.title.trim() || content.split('\n')[0].slice(0, 48).trim() || 'Untitled'
	const t = now()
	const item: Template = {
		id: uid(),
		title,
		content,
		pinned: false,
		createdAt: t,
		updatedAt: t,
	}
	return { templates: [...store.templates, item] }
}

export function updateTemplate(
	store: TemplateStore,
	id: string,
	input: { title: string; content: string },
): TemplateStore {
	const content = clean(input.content)
	if (!content.trim()) return store
	const title = input.title.trim() || content.split('\n')[0].slice(0, 48).trim() || 'Untitled'
	return {
		templates: store.templates.map(t =>
			t.id === id ? { ...t, title, content, updatedAt: now() } : t,
		),
	}
}

export function removeTemplate(store: TemplateStore, id: string): TemplateStore {
	return { templates: store.templates.filter(t => t.id !== id) }
}

export function togglePin(store: TemplateStore, id: string): TemplateStore {
	return {
		templates: store.templates.map(t =>
			t.id === id ? { ...t, pinned: !t.pinned, updatedAt: now() } : t,
		),
	}
}

export function insertTemplateText(
	current: string,
	template: string,
	cursorStart?: number,
	cursorEnd?: number,
): { text: string; cursor: number } {
	const base = typeof current === 'string' ? current : ''
	const insert = clean(template)
	const start = clampIndex(cursorStart ?? base.length, base.length)
	const end = clampIndex(cursorEnd ?? start, base.length)
	const before = base.slice(0, Math.min(start, end))
	const after = base.slice(Math.max(start, end))
	const glue = before && !before.endsWith('\n') && !insert.startsWith('\n') ? '' : ''
	const text = before + glue + insert + after
	return { text, cursor: (before + glue + insert).length }
}

function clampIndex(value: number, max: number): number {
	if (!Number.isFinite(value)) return max
	if (value < 0) return 0
	if (value > max) return max
	return Math.floor(value)
}
