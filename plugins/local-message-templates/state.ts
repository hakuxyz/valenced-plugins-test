import { mergeStore, type TemplateStore, DefaultStore } from './store'

let currentStore: TemplateStore = DefaultStore
let persist: ((next: TemplateStore) => void) | undefined
const listeners = new Set<() => void>()
const openListeners = new Set<() => void>()

export function getStore(): TemplateStore {
	return currentStore
}

export function setStore(next: TemplateStore): void {
	currentStore = mergeStore(next)
	try { persist?.(currentStore) } catch {}
	for (const fn of Array.from(listeners)) {
		try { fn() } catch {}
	}
}

export function subscribe(fn: () => void): () => void {
	listeners.add(fn)
	return () => { listeners.delete(fn) }
}

export function initStore(value: unknown, save: (next: TemplateStore) => void): void {
	currentStore = mergeStore(value as any)
	persist = save
}

export function resetState(): void {
	persist = undefined
	currentStore = DefaultStore
	listeners.clear()
	openListeners.clear()
}

export function openPicker(): void {
	for (const fn of Array.from(openListeners)) {
		try { fn() } catch {}
	}
}

export function onOpen(fn: () => void): () => void {
	openListeners.add(fn)
	return () => { openListeners.delete(fn) }
}
