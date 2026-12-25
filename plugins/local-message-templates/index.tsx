import { instead, after } from '@valenced/patcher'
import { cloneElement, createElement, isValidElement, useEffect, useState } from 'react'
import * as RN from 'react-native'
const Pressable: any = (RN as any).Pressable ?? (RN as any).TouchableOpacity ?? 'Pressable'
const StyleSheet: any = (RN as any).StyleSheet ?? { create: (x: any) => x, hairlineWidth: 1, absoluteFillObject: {} }
const Text: any = (RN as any).Text ?? 'Text'
const View: any = (RN as any).View ?? 'View'
import TemplatePicker from './picker'
import { applyText, hookModules, readDraft, resetInserter, selectedChannelId } from './insert'
import { DefaultStore, insertTemplateText, type TemplateStore } from './store'
import { getStore, initStore, onOpen, openPicker, resetState, setStore, subscribe } from './state'
import SettingsComponent from './settings'
import type { ReactElement } from 'react'

type Cleanup = (...fns: Array<() => unknown>) => void

function getModuleWithImportedPath<T = any>(path: string, cb: (mod: T) => void): () => void {
	try {
		const finder = (globalThis as any).valenced?.modules?.finders?.getModuleWithImportedPath
		if (typeof finder === 'function') return finder(path, cb)
	} catch {}
	return () => {}
}

const BUTTON_KEY = 'hakuxyz-local-message-templates-button'
const PICKER_KEY = 'hakuxyz-local-message-templates-picker'

let ChatInputActionButton: any
let report: ((err: unknown, ctx?: string) => void) | undefined

function log(msg: string, extra?: unknown) {
	try {
		const line = extra === undefined ? msg : `${msg} ${safeJson(extra)}`
		console.log(`[local-message-templates] ${line}`)
	} catch {}
}

function safeJson(value: unknown): string {
	try {
		return JSON.stringify(value)
	} catch {
		return String(value)
	}
}

function err(ctx: string, error: unknown) {
	log(`error:${ctx}`, error instanceof Error ? error.message : String(error))
	try {
		report?.(error, ctx)
	} catch {}
}

function useStore(): TemplateStore {
	const [, bump] = useState(0)
	useEffect(() => subscribe(() => bump((v: number) => v + 1)), [])
	return getStore()
}

function doInsert(content: string) {
	const channelId = selectedChannelId()
	if (!channelId) {
		log('insert skipped: no selected channel')
		return
	}
	const current = readDraft(channelId)
	const next = insertTemplateText(current, content, current.length, current.length)
	applyText(channelId, next.text)
}

function TemplatesIcon({ size, color, style }: any) {
	const s = typeof size === 'number' ? size : 20
	const c = color ?? style?.tintColor ?? style?.color ?? '#dbdee1'
	return createElement(Text, { style: [{ color: c, fontSize: s, lineHeight: s + 2, fontWeight: '600' }, style] }, '▤')
}

function TemplatesButton() {
	if (ChatInputActionButton) {
		return createElement(ChatInputActionButton, {
			key: BUTTON_KEY,
			accessibilityLabel: 'Message templates',
			onPress: openPicker,
			IconComponent: TemplatesIcon,
		})
	}
	return createElement(
		Pressable,
		{
			key: BUTTON_KEY,
			accessibilityRole: 'button',
			accessibilityLabel: 'Message templates',
			onPress: openPicker,
			style: ({ pressed }: any) => [styles.button, pressed && styles.pressed],
		},
		createElement(Text, { style: styles.icon }, '▤'),
	)
}

function TemplatesOverlay() {
	const [visible, setVisible] = useState(false)
	const store = useStore()

	useEffect(() => onOpen(() => setVisible(true)), [])

	return createElement(TemplatePicker, {
		visible,
		store,
		onClose: () => setVisible(false),
		onInsert: (content: string) => {
			doInsert(content)
			setVisible(false)
		},
		onChange: setStore,
	})
}

function nameOf(node: any): string {
	const t = node?.type
	if (typeof t === 'string') return t
	return t?.displayName ?? t?.name ?? t?.type?.displayName ?? t?.type?.name ?? t?.render?.name ?? ''
}

function collectNames(node: any, out: string[], depth = 0) {
	if (!node || depth > 6) return
	if (Array.isArray(node)) {
		for (const item of node) collectNames(item, out, depth + 1)
		return
	}
	if (!isValidElement(node)) return
	const n = nameOf(node)
	if (n) out.push(n)
	const kids = (node as any).props?.children
	if (kids) collectNames(kids, out, depth + 1)
}

function insertNode(node: any, el: ReactElement, depth = 0): any {
	if (!isValidElement(node) || depth > 10) return
	const props: any = (node as any).props ?? {}
	const kids = props.children
	const list: any[] = Array.isArray(kids) ? kids : kids == null ? [] : [kids]

	const names = new Set(['ChatInputImageCarousel', 'ChatInputActionBar', 'ChatInputRightActions', 'ChatInputActions'])
	const at = list.findIndex(k => isValidElement(k) && names.has(nameOf(k)))
	if (at >= 0) {
		const next = [...list]
		next.splice(at, 0, el)
		return cloneElement(node as ReactElement, undefined, ...next)
	}

	for (const [i, k] of list.entries()) {
		const hit = insertNode(k, el, depth + 1)
		if (!hit) continue
		const next = [...list]
		next[i] = hit
		return cloneElement(node as ReactElement, undefined, ...next)
	}
}

function injectIntoTree(tree: any): any {
	if (!isValidElement(tree)) return tree
	const root = tree as ReactElement<any>
	const props: any = (root as any).props ?? {}
	const kids = props.children
	const list: any[] = Array.isArray(kids) ? kids : kids == null ? [] : [kids]
	const filtered = list.filter((k: any) => k?.key !== BUTTON_KEY && k?.key !== PICKER_KEY)
	const withPicker = [createElement(TemplatesOverlay, { key: PICKER_KEY }), ...filtered]
	const base = cloneElement(root, undefined, ...withPicker)
	const injected = insertNode(base, createElement(TemplatesButton, { key: BUTTON_KEY }))
	if (injected) return injected

	const names: string[] = []
	collectNames(base, names)
	log('insertNode found no target container', { names: names.slice(0, 40) })
	return base
}

function injectIntoRightActions(res: any): any {
	try {
		if (!res || typeof res !== 'object') return res
		const props = res.props ?? {}
		const kids = props.children
		const list: any[] = Array.isArray(kids) ? kids : kids == null ? [] : [kids]
		if (list.some((k: any) => k?.key === BUTTON_KEY)) return res
		const button = createElement(TemplatesButton, { key: BUTTON_KEY })
		const next = [button, ...list]
		return { ...res, props: { ...props, children: next } }
	} catch (e) {
		err('right-actions-inject', e)
		return res
	}
}

export default plugin({
	jsonStorage: {
		load: true,
		default: DefaultStore,
	},
	start(api: any) {
		const { cleanup, jsonStorage } = api
		report = typeof api?.reportError === 'function' ? api.reportError.bind(api) : undefined
		log('start')

		const cache = (jsonStorage as any)?.cache ?? (jsonStorage as any)?.data ?? DefaultStore
		initStore(cache, (next) => { void (jsonStorage as any)?.set?.(next) })
		cleanup(() => {
			report = undefined
			ChatInputActionButton = undefined
			resetState()
			resetInserter()
		})

		hookModules(cleanup)

		let chatInputPatched = false
		let rightActionsPatched = false

		cleanup(
			getModuleWithImportedPath<any>(
				'modules/chat_input/native/action_buttons/ChatInputActionButton.tsx',
				(mod) => {
					if (mod?.default) {
						ChatInputActionButton = mod.default
						log('ChatInputActionButton module found')
					}
				},
			),
		)

		cleanup(
			getModuleWithImportedPath<any>(
				'modules/chat_input/native/action_buttons/ChatInputRightActions.tsx',
				(mod) => {
					const original = mod?.default
					if (!original || typeof original.type !== 'function') {
						log('ChatInputRightActions missing default.type')
						return
					}
					rightActionsPatched = true
					log('ChatInputRightActions module patched')
					cleanup(
						after(original, 'type', (res: any) => injectIntoRightActions(res)),
					)
				},
			),
		)

		cleanup(
			getModuleWithImportedPath<any>(
				'modules/chat_input/native/ChatInput.tsx',
				(mod) => {
					const original = mod?.default
					if (!original || typeof original.type !== 'function') {
						err('chat-input-module', new Error('ChatInput.default.type missing'))
						return
					}
					chatInputPatched = true
					log('ChatInput module patched')
					cleanup(
						instead(original, 'type', (args: any[], real: any) => {
							try {
								const res = real(...args)
								return injectIntoTree(res)
							} catch (e) {
								err('chat-input-render', e)
								return real(...args)
							}
						}),
					)
				},
			),
		)

		queueMicrotask(() => {
			if (!chatInputPatched) {
				err('chat-input-module', new Error('ChatInput module not found: modules/chat_input/native/ChatInput.tsx'))
			}
			if (!rightActionsPatched) {
				log('ChatInputRightActions not patched (fallback to ChatInput tree injection only)')
			}
		})
	},
	SettingsComponent,
})

const styles = StyleSheet.create({
	button: {
		width: 36,
		height: 36,
		borderRadius: 18,
		alignItems: 'center',
		justifyContent: 'center',
		alignSelf: 'center',
		marginLeft: 4,
		backgroundColor: '#2b2d31',
	},
	pressed: {
		backgroundColor: '#3f4147',
	},
	icon: {
		color: '#dbdee1',
		fontSize: 16,
		fontWeight: '600',
	},
})
