import { getModules } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
import { getErrorStack } from '@valenced/utils/error'
import React, { createElement, useEffect, useState } from 'react'
import { Text as RNText } from 'react-native'
import SettingsComponent from './settings'
import { DefaultSettings, mergeSettings } from './shared'
import type { Settings } from './shared'

type Cleanup = (...fns: Array<() => unknown>) => void
type AnyFunction = (...args: any[]) => any

let storageCache: Partial<Settings> | undefined
let report: ((msg: string) => void) | undefined

function currentSettings(): Settings {
	return mergeSettings(storageCache)
}

function hslToHex(h: number, s: number, l: number): string {
	const a = (s * Math.min(l, 1 - l)) / 100
	const f = (n: number) => {
		const k = (n + h / 30) % 12
		const color = l / 100 - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
		return Math.round(255 * color)
			.toString(16)
			.padStart(2, '0')
	}
	return `#${f(0)}${f(8)}${f(4)}`
}

function rainbowColor(offset: number, index: number): string {
	// spread chars across hue wheel and shift by offset
	const hue = (offset * 18 + index * 28) % 360
	return hslToHex(hue < 0 ? hue + 360 : hue, 90, 65)
}

function RainbowChunk(props: { text: string }) {
	const [tick, setTick] = useState(0)
	const speed = currentSettings().speed

	useEffect(() => {
		if (!currentSettings().enabled) return
		const ms = Math.max(40, Math.round(120 / Math.max(0.25, speed)))
		const timer = setInterval(() => setTick(t => (t + 1) % 360), ms)
		return () => clearInterval(timer)
	}, [speed])

	if (!currentSettings().enabled) return createElement(RNText, null, props.text)

	const chars = Array.from(props.text)
	return createElement(
		RNText,
		null,
		...chars.map((ch, i) =>
			createElement(RNText, { key: i, style: { color: rainbowColor(tick, i) } }, ch),
		),
	)
}

let loggedRender = false
function wrapTextNode(node: any, output: AnyFunction, state: any, original: AnyFunction) {
	const result = original(node, output, state)
	try {
		if (!currentSettings().enabled) return result
		const content = node?.content
		if (typeof content !== 'string' || !content) return result
		// skip whitespace-only chunks to save work
		if (!/\S/.test(content)) return result
		if (!loggedRender) {
			loggedRender = true
		console.error('[rainbow-text] rendering rainbow chunk: ' + content.slice(0, 30))
		}
		return createElement(RNText, { style: { color: '#ff2d55' } }, content)
	} catch (e) {
		console.error('[rainbow-text] render error: ' + String(e))
		return result
	}
}

export default plugin<{ jsonStorage: Settings }>({
	jsonStorage: {
		load: true,
		default: DefaultSettings,
	},

	start({ cleanup, jsonStorage: storage, plugin }) {
		const onError = (error: unknown, ctx: string) =>
			plugin.reportError(`[rainbow-text] ${ctx}: ${getErrorStack(error)}`)
		report = (msg: string) => plugin.reportError(msg)

		storageCache = storage.cache as Partial<Settings> | undefined
		cleanup(
			storage.subscribe(() => {
				storageCache = storage.cache as Partial<Settings> | undefined
			}),
		)
		cleanup(() => {
			storageCache = undefined
			report = undefined
		})

		let patchedAny = false

		let loggedPatched = false
		const patchRules = (rules: any, source: string) => {
			if (!rules || typeof rules !== 'object') return
			for (const ruleName of ['text', 'heading', 'subtext']) {
				const rule = rules[ruleName]
				if (!rule || typeof rule.react !== 'function') continue
				if ((rule.react as any).__rainbowWrapped) continue
				const original = rule.react.bind(rule)
				const wrapped = (node: any, output: AnyFunction, state: any) =>
					wrapTextNode(node, output, state, original)
				;(wrapped as any).__rainbowWrapped = true
				rule.react = wrapped
				patchedAny = true
				if (!loggedPatched) {
					loggedPatched = true
					console.error(`[rainbow-text] patched ${ruleName} from ${source}`)
					onError(new Error(`patched ${ruleName} from ${source}`), 'debug')
				}
				cleanup(() => {
					try {
						if (rule.react === wrapped) rule.react = original
					} catch (e) {
						onError(e, `restore ${ruleName}`)
					}
				})
			}
		}

		const handle = (mod: any) => {
			try {
				patchRules(mod?.defaultRules, 'defaultRules')
				patchRules(mod?.default?.defaultRules, 'default.defaultRules')
				patchRules(mod?.rules, 'rules')
				// some builds export the rules object directly
				if (mod?.text?.react) patchRules(mod, 'direct')
			} catch (e) {
				onError(e, 'patch parser rules')
			}
		}

		cleanup(getModules(withProps('reactParserFor'), handle, { max: 10 }))
		cleanup(getModules(withProps('defaultRules'), handle, { max: 10 }))

		const timer = setTimeout(() => {
			if (!patchedAny) {
				plugin.reportError('[rainbow-text] markdown parser rules not found')
			}
		}, 8000)
		cleanup(() => clearTimeout(timer))
	},

	SettingsComponent,
})
