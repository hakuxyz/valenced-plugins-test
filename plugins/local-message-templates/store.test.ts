import { test, expect } from 'bun:test'
import {
	addTemplate,
	filterTemplates,
	insertTemplateText,
	mergeStore,
	removeTemplate,
	togglePin,
	updateTemplate,
} from './store'

test('add, edit, delete template', () => {
	let store = { templates: [] as any[] }
	store = addTemplate(store, { title: 'Hi', content: 'Hello there' })
	expect(store.templates.length).toBe(1)
	const id = store.templates[0].id
	expect(store.templates[0].title).toBe('Hi')
	expect(store.templates[0].content).toBe('Hello there')

	store = updateTemplate(store, id, { title: 'Hi!', content: 'Hello world' })
	expect(store.templates[0].title).toBe('Hi!')
	expect(store.templates[0].content).toBe('Hello world')

	store = removeTemplate(store, id)
	expect(store.templates.length).toBe(0)
})

test('filter and pin sorting', () => {
	let store = { templates: [] as any[] }
	store = addTemplate(store, { title: 'Greeting', content: 'Hello' })
	store = addTemplate(store, { title: 'Support', content: 'Please restart' })
	const greetingId = store.templates.find((t: any) => t.title === 'Greeting').id
	store = togglePin(store, greetingId)

	const filtered = filterTemplates(store.templates as any, 'rest')
	expect(filtered.map(t => t.title)).toEqual(['Support'])

	const all = filterTemplates(store.templates as any, '')
	expect(all[0].title).toBe('Greeting')
	expect(all[0].pinned).toBe(true)
})

test('insert template text at cursor and merge cleanup', () => {
	const r = insertTemplateText('hello world', 'nice ', 6, 6)
	expect(r.text).toBe('hello nice world')
	expect(r.cursor).toBe(11)

	const end = insertTemplateText('hey', 'you', undefined, undefined)
	expect(end.text).toBe('heyyou')

	const merged = mergeStore({ templates: [{ title: '', content: 'x' }, { content: '' } as any, null as any] })
	expect(merged.templates.length).toBe(1)
	expect(merged.templates[0].title).toBe('x')
})
