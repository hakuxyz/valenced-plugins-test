import { lookupModules } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
import { writeFileSync } from '@valenced/modules/native/fs'

const RULE_NAMES = [
	'text',
	'strong',
	'em',
	'codeBlock',
	'inlineCode',
	'url',
	'br',
	'paragraph',
	'mask',
	'link',
	'mention',
	'channelLink',
	'emoji',
	'subtext',
	'heading',
	'list',
	'blockquote',
	'newline',
	'escape',
]

function brief(value: unknown, depth = 0): unknown {
	try {
		if (value === null || value === undefined) return String(value)
		if (typeof value === 'function') return `fn: ${String(value).slice(0, 260)}`
		if (typeof value !== 'object') return String(value).slice(0, 200)
		if (depth > 3) return '[deep]'
		if (Array.isArray(value)) {
			return value.slice(0, 4).map((entry) => brief(entry, depth + 1))
		}
		const record = value as Record<string, unknown>
		if (record.$$typeof) {
			return {
				react: true,
				type: typeof record.type === 'string' ? record.type : String(record.type),
				props: brief(record.props, depth + 1),
			}
		}
		const out: Record<string, unknown> = {}
		for (const key of Object.keys(record).slice(0, 25)) {
			out[key] = brief(record[key], depth + 1)
		}
		return out
	} catch (e) {
		return `error: ${String(e)}`
	}
}

function collect(filter: any, label: string, out: Record<string, unknown>) {
	const mods: Array<Record<string, unknown>> = []
	let i = 0
	for (const found of lookupModules(filter)) {
		mods.push({ label: `${label}${i++}`, exports: found[0] as unknown as Record<string, unknown> })
	}
	out[`${label}Count`] = mods.length
	return mods
}

export default plugin({
	start() {
		const out: Record<string, unknown> = {}

		const candidates = [
			...collect(withProps('reactParserFor'), 'reactParserFor', out),
			...collect(withProps('defaultRules'), 'defaultRules', out),
			...collect(withProps('parse', 'defaultRules'), 'parseDefaultRules', out),
			...collect(withProps('parseToAST'), 'parseToAST', out),
			...collect(withProps('RULES'), 'RULES', out),
			...collect(withProps('MarkdownParser'), 'MarkdownParser', out),
		]

		const seen = new Set<unknown>()
		const uniq = candidates.filter((c) => {
			if (seen.has(c.exports)) return false
			seen.add(c.exports)
			return true
		})

		for (const entry of uniq) {
			const exports = entry.exports as Record<string, unknown>
			const details: Record<string, unknown> = { keys: Object.keys(exports).slice(0, 40) }
			for (const fnName of ['reactParserFor', 'parse', 'parseToAST', 'parseAutoModerationSystemMessageToAST']) {
				if (typeof exports[fnName] === 'function') {
					try { details[`${fnName}Src`] = String(exports[fnName]).slice(0, 500) } catch {}
				}
			}
			const rules = (exports.defaultRules ?? exports.RULES ?? exports.rules) as Record<string, unknown> | undefined
			if (rules && typeof rules === 'object') {
				details.ruleNames = Object.keys(rules)
				const picked: Record<string, unknown> = {}
				for (const name of RULE_NAMES) {
					const rule = rules[name] as Record<string, unknown> | undefined
					if (!rule) continue
					picked[name] = brief(rule)
				}
				details.pickedRules = picked
			}
			out[String(entry.label)] = details
		}

		// try live parse on any promising module
		for (const entry of uniq) {
			const exports = entry.exports as Record<string, unknown>
			if (typeof exports.reactParserFor !== 'function') continue
			const rules = (exports.defaultRules ?? exports.RULES) as unknown
			if (!rules || typeof rules !== 'object') continue
			try {
				const parser = (exports.reactParserFor as (r: unknown) => (c: string) => unknown)(rules)
				out[`trial:${entry.label}`] = brief(parser('hello *world* **bold** `code` https://x.y'))
			} catch (e) {
				out[`trial:${entry.label}`] = `error: ${String(e)}`
			}
		}

		const json = JSON.stringify(out, null, 1)
		try {
			writeFileSync('/sdcard/Download/vl-probe2.json', json)
			console.error(`VLPROBE2 wrote ${json.length} bytes`)
		} catch (e) {
			console.error(`VLPROBE2 write failed: ${String(e)}`)
		}
		for (let i = 0; i < json.length; i += 3000) {
			console.error(`VLPROBE2 ${json.slice(i, i + 3000)}`)
		}
	},
})
