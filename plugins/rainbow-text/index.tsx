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
	const hue = (offset * 18 + index * 28) % 360
	return hslToHex(hue < 0 ? hue + 360 : hue, 90, 65)
}

function RainbowText(props: { text: string }) {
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
			createElement(
				RNText,
				{ key: i, style: { color: rainbowColor(tick, i) } },
				ch,
			),
		),
	)
}

function wrapTextNode(node: any, output: AnyFunction, state: any, original: AnyFunction) {
	const result = original(node, output, state)
	try {
		if (!currentSettings().enabled) return result
		const content = node?.content
		if (typeof content !== 'string' || !content) return result
		if (!/\S/.test(content)) return result
		return createElement(RainbowText, { text: content })
	} catch {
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

		storageCache = storage.cache as Partial<Settings> | undefined
		cleanup(
			storage.subscribe(() => {
				storageCache = storage.cache as Partial<Settings> | undefined
			}),
		)
		cleanup(() => {
			storageCache = undefined
		})

		let patchedAny = false

		const patchRule = (rules: any, ruleName: string, source: string) => {
			const rule = rules?.[ruleName]
			if (!rule || typeof rule.react !== 'function') return
			if ((rule.react as any).__rainbowWrapped) return
			const original = rule.react.bind(rule)
			const wrapped = (node: any, output: AnyFunction, state: any) =>
				wrapTextNode(node, output, state, original)
			;(wrapped as any).__rainbowWrapped = true
			rule.react = wrapped
			patchedAny = true
			cleanup(() => {
				try {
					if (rule.react === wrapped) rule.react = original
				} catch (e) {
					onError(e, `restore ${ruleName}`)
				}
			})
		}

		const patchRules = (rules: any, source: string) => {
			if (!rules || typeof rules !== 'object') return
			for (const name of Object.keys(rules)) {
				try {
					patchRule(rules, name, source)
				} catch (e) {
					onError(e, `patch ${name}`)
				}
			}
		}

		const handle = (mod: any) => {
			try {
				patchRules(mod?.defaultRules, 'defaultRules')
				patchRules(mod?.default?.defaultRules, 'default.defaultRules')
				patchRules(mod?.rules, 'rules')
				patchRules(mod?.RULES, 'RULES')
				if (mod?.text?.react) patchRules(mod, 'direct')

				if (typeof mod?.reactParserFor === 'function' && !(mod.reactParserFor as any).__rainbowWrapped) {
					const original = mod.reactParserFor.bind(mod)
					const wrapped = (rules: any, ...rest: any[]) => {
						patchRules(rules, 'reactParserFor')
						return original(rules, ...rest)
					}
					;(wrapped as any).__rainbowWrapped = true
					mod.reactParserFor = wrapped
					patchedAny = true
					cleanup(() => {
						try {
							if (mod.reactParserFor === wrapped) mod.reactParserFor = original
						} catch (e) {
							onError(e, 'restore reactParserFor')
						}
					})
				}
			} catch (e) {
				onError(e, 'patch parser rules')
			}
		}

		cleanup(getModules(withProps('reactParserFor'), handle, { max: 10 }))
		cleanup(getModules(withProps('defaultRules'), handle, { max: 10 }))
		cleanup(getModules(withProps('parse', 'defaultRules'), handle, { max: 10 }))

		const timer = setTimeout(() => {
			if (!patchedAny) plugin.reportError('[rainbow-text] markdown parser rules not found')
		}, 8000)
		cleanup(() => clearTimeout(timer))
	},

	SettingsComponent,
})
