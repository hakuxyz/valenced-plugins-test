import { getModules } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
import { writeFileSync } from '@valenced/modules/native/fs'

type Cleanup = (...fns: Array<() => unknown>) => void

function brief(value: unknown, depth = 0): unknown {
	try {
		if (value === null || value === undefined) return String(value)
		if (typeof value === 'function') return `fn: ${String(value).slice(0, 260)}`
		if (typeof value !== 'object') return String(value).slice(0, 200)
		if (depth > 3) return '[deep]'
		if (Array.isArray(value)) return value.slice(0, 4).map(v => brief(v, depth + 1))
		const record = value as Record<string, unknown>
		if (record.$$typeof) {
			return {
				react: true,
				type: typeof record.type === 'string' ? record.type : String(record.type),
				props: brief(record.props, depth + 1),
			}
		}
		const out: Record<string, unknown> = {}
		for (const key of Object.keys(record).slice(0, 25)) out[key] = brief(record[key], depth + 1)
		return out
	} catch (e) {
		return `error: ${String(e)}`
	}
}

export default plugin({
	start({ cleanup }) {
		const out: Record<string, unknown> = { startedAt: Date.now() }
		const seen = new Set<unknown>()
		let count = 0

		const add = (label: string, mod: any) => {
			if (!mod || seen.has(mod)) return
			seen.add(mod)
			const i = count++
			const details: Record<string, unknown> = {
				label,
				keys: typeof mod === 'object' ? Object.keys(mod).slice(0, 50) : typeof mod,
			}
			for (const fnName of ['reactParserFor', 'parse', 'parseToAST', 'parseAutoModerationSystemMessageToAST']) {
				if (typeof mod[fnName] === 'function') {
					try { details[`${fnName}Src`] = String(mod[fnName]).slice(0, 500) } catch {}
				}
			}
			const rules = (mod.defaultRules ?? mod.RULES ?? mod.rules) as Record<string, unknown> | undefined
			if (rules && typeof rules === 'object') {
				details.ruleNames = Object.keys(rules)
				const picked: Record<string, unknown> = {}
				for (const name of ['text', 'strong', 'em', 'link', 'url', 'newline', 'paragraph', 'heading', 'subtext', 'inlineCode', 'codeBlock', 'emoji', 'mention', 'channelMention']) {
					const rule = rules[name] as Record<string, unknown> | undefined
					if (rule) picked[name] = brief(rule)
				}
				details.pickedRules = picked
			}
			if (typeof mod.reactParserFor === 'function') {
				const rules = (mod.defaultRules ?? mod.RULES ?? mod.rules) as unknown
				if (rules && typeof rules === 'object') {
					try {
						const parser = (mod.reactParserFor as any)(rules)
						details.trial = brief(parser('hello *world* **bold** `code` https://x.y'))
					} catch (e) {
						details.trial = `error: ${String(e)}`
					}
				}
			}
			out[`mod${i}`] = details
		}

		const watch = (filter: any, label: string) => {
			try {
				cleanup(getModules(filter, (mod: any) => add(label, mod), { max: 20 }))
			} catch (e) {
				out[`${label}Error`] = String(e)
			}
		}

		watch(withProps('reactParserFor'), 'reactParserFor')
		watch(withProps('defaultRules'), 'defaultRules')
		watch(withProps('parse', 'defaultRules'), 'parseDefaultRules')
		watch(withProps('parseToAST'), 'parseToAST')
		watch(withProps('RULES'), 'RULES')
		watch(withProps('renderMessageContent'), 'renderMessageContent')
		watch(withProps('renderAST'), 'renderAST')

		const dump = () => {
			out.finishedAt = Date.now()
			out.count = count
			const json = JSON.stringify(out, null, 1)
			try {
				writeFileSync('/sdcard/Download/vl-probe2.json', json)
				console.error(`VLPROBE2 wrote ${json.length} bytes`)
			} catch (e) {
				console.error(`VLPROBE2 write failed: ${String(e)}`)
			}
			for (let i = 0; i < json.length; i += 3000) console.error(`VLPROBE2 ${json.slice(i, i + 3000)}`)
		}

		const t1 = setTimeout(dump, 4000)
		const t2 = setTimeout(dump, 10000)
		cleanup(() => clearTimeout(t1))
		cleanup(() => clearTimeout(t2))
	},
})
