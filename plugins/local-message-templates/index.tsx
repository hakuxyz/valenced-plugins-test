import { instead } from '@valenced/patcher'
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

function useStore(): TemplateStore {
	const [, bump] = useState(0)
	useEffect(() => subscribe(() => bump(v => v + 1)), [])
	return getStore()
}

function doInsert(content: string) {
	const channelId = selectedChannelId()
	if (!channelId) return
	const current = readDraft(channelId)
	const next = insertTemplateText(current, content, current.length, current.length)
	applyText(channelId, next.text)
}

function TemplatesButton() {
	return (
		<Pressable
			key={BUTTON_KEY}
			accessibilityRole="button"
			accessibilityLabel="Open message templates"
			onPress={openPicker}
			style={({ pressed }) => [styles.button, pressed && styles.pressed]}
		>
			<Text style={styles.icon}>▤</Text>
		</Pressable>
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
	return t?.displayName ?? t?.name ?? t?.type?.name ?? t?.render?.name ?? ''
}

function insertNode(node: any, el: ReactElement, depth = 0): any {
	if (!isValidElement(node) || depth > 10) return
	const props: any = node.props ?? {}
	const kids = props.children
	const list: any[] = Array.isArray(kids) ? kids : kids == null ? [] : [kids]

	const names = new Set(['ChatInputImageCarousel', 'ChatInputActionBar', 'ChatInputRightActions'])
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

function inject(tree: any): any {
	if (!isValidElement(tree)) return tree
	const root = tree as ReactElement<any>
	const props: any = root.props ?? {}
	const kids = props.children
	const list: any[] = Array.isArray(kids) ? kids : kids == null ? [] : [kids]
	const filtered = list.filter((k: any) => k?.key !== BUTTON_KEY && k?.key !== PICKER_KEY)
	const withPicker = [createElement(TemplatesOverlay, { key: PICKER_KEY }), ...filtered]
	const base = cloneElement(root, undefined, ...withPicker)
	return insertNode(base, createElement(TemplatesButton, { key: BUTTON_KEY })) ?? base
}

export default plugin({
	jsonStorage: {
		load: true,
		default: DefaultStore,
	},
	start({ cleanup, jsonStorage }) {
		const cache = (jsonStorage as any)?.cache ?? (jsonStorage as any)?.data ?? DefaultStore
		initStore(cache, (next) => { void (jsonStorage as any)?.set?.(next) })
		cleanup(() => {
			resetState()
			resetInserter()
		})

		hookModules(cleanup)

		cleanup(
			getModuleWithImportedPath(
				'modules/chat_input/native/ChatInput.tsx',
				(mod: any) => {
					const original = mod?.default
					if (!original || typeof original.type !== 'function') return
					cleanup(
						instead(original, 'type', (args: any[], real: any) => {
							try {
								const res = real(...args)
								return inject(res)
							} catch {
								return real(...args)
							}
						}),
					)
				},
			),
		)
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
