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

export default plugin({
	start() {
		const out: Record<string, unknown> = {}

		const modules: Array<{ label: string; exports: Record<string, unknown> }> = []
		let index = 0
		for (const found of lookupModules(withProps('reactParserFor'))) {
			modules.push({ label: `parser${index++}`, exports: found[0] as unknown as Record<string, unknown> })
		}
		out.parserModules = modules.map((entry) => entry.label)

		for (const entry of modules) {
			const exports = entry.exports
			const details: Record<string, unknown> = {
				keys: Object.keys(exports),
			}
			try {
				details.reactParserForSrc = String(exports.reactParserFor).slice(0, 500)
			} catch (e) {
				details.reactParserForSrc = String(e)
			}
			try {
				if (typeof exports.parse === 'function') {
					details.parseSrc = String(exports.parse).slice(0, 400)
				}
			} catch {}
			const rules = exports.defaultRules as Record<string, unknown> | undefined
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
			out[entry.label] = details
		}

		// live trial: parse a message and stringify the react tree
		for (const entry of modules) {
			const exports = entry.exports
			if (typeof exports.reactParserFor !== 'function') continue
			if (typeof exports.defaultRules !== 'object') continue
			try {
				const parser = (exports.reactParserFor as (r: unknown) => (c: string) => unknown)(
					exports.defaultRules,
				)
				const tree = parser('hello *world* and **bold** `code`')
				out[`trial:${entry.label}`] = brief(tree)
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
