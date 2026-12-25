import { Stores } from '@valenced/discord/flux'
import { getModules } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
type AnyFunction = (...args: any[]) => any

type Cleanup = (...fns: Array<() => unknown>) => void

const draftStores = new Set<any>()
const dispatchers = new Set<any>()
const componentDispatches = new Set<any>()
const insertModules = new Set<any>()

function store(name: string): Record<string, any> | undefined {
	try {
		return (Stores as unknown as Record<string, Record<string, any>>)[name]
	} catch {
		return undefined
	}
}

export function selectedChannelId(): string {
	try {
		return store('SelectedChannelStore')?.getChannelId?.() ?? ''
	} catch {
		return ''
	}
}

export function readDraft(channelId: string): string {
	try {
		const d = store('DraftStore')?.getDraft?.(channelId, 0)
		if (typeof d === 'string') return d
	} catch {}
	return ''
}

function call(mod: any, key: string, args: any[]): boolean {
	try {
		const fn = mod?.[key]
		if (typeof fn !== 'function') return false
		fn.call(mod, ...args)
		return true
	} catch {
		return false
	}
}

function getDispatchFn(): ((type: string, payload: any) => void) | undefined {
	for (const mod of componentDispatches) {
		try {
			const cd = mod?.ComponentDispatch ?? mod?.default?.ComponentDispatch ?? mod
			const fn = cd?.dispatchToLastSubscribed ?? cd?.dispatch
			if (typeof fn === 'function') return fn.bind(cd)
		} catch {}
	}
	return undefined
}

export function applyText(channelId: string, text: string): void {
	for (const mod of insertModules) {
		call(mod, 'insertText', [text])
		call(mod, 'insertText', [channelId, text])
		call(mod, 'setText', [text])
		call(mod, 'setText', [channelId, text])
		call(mod, 'changeText', [text])
		call(mod, 'handleTextChanged', [text])
	}

	const allDrafts = new Set<any>(draftStores)
	const ds = store('DraftStore')
	if (ds) allDrafts.add(ds)
	for (const d of allDrafts) {
		if (!d || !channelId) continue
		for (const key of ['saveDraft', 'changeDraft', 'updateDraft', 'setDraft']) {
			const fn = d?.[key]
			if (typeof fn !== 'function') continue
			try { fn.call(d, channelId, text, 0) } catch {}
			try { fn.call(d, channelId, text) } catch {}
		}
	}

	const allDispatchers = new Set<any>(dispatchers)
	try {
		const f = (Stores as any)?.FluxDispatcher
		if (f) allDispatchers.add(f)
	} catch {}
	for (const dispatcher of allDispatchers) {
		if (!dispatcher || typeof dispatcher.dispatch !== 'function') continue
		for (const payload of [
			{ type: 'DRAFT_CHANGE', channelId, draft: text },
			{ type: 'DRAFT_SAVE', channelId, draft: text },
			{ type: 'TEXT_CHANGED', channelId, text },
			{ type: 'CHANNEL_TEXT_AREA_UPDATE', channelId, text },
		]) {
			try { dispatcher.dispatch(payload) } catch {}
		}
	}

	const dispatch = getDispatchFn()
	if (dispatch) {
		for (const payload of [{ content: text }, { plainText: text }, { text }, { content: text, channelId }]) {
			try { dispatch('INSERT_TEXT', payload) } catch {}
		}
	}
}

export function hookModules(cleanup: Cleanup): void {
	cleanup(
		getModules(withProps('getDraft', 'saveDraft'), (mod: any) => { draftStores.add(mod) }, { max: 5 }),
	)
	cleanup(
		getModules(withProps('dispatch', 'subscribe'), (mod: any) => { dispatchers.add(mod) }, { max: 5 }),
	)
	cleanup(
		getModules(withProps('ComponentDispatch'), (mod: any) => { componentDispatches.add(mod) }, { max: 5 }),
	)
	cleanup(
		getModules(withProps('insertText'), (mod: any) => { insertModules.add(mod) }, { max: 5 }),
	)
	cleanup(
		getModules(withProps('setText', 'clearText'), (mod: any) => { insertModules.add(mod) }, { max: 5 }),
	)
}

export function resetInserter(): void {
	draftStores.clear()
	dispatchers.clear()
	componentDispatches.clear()
	insertModules.clear()
}
