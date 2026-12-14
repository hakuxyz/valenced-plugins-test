import { Stores } from '@valenced/discord/flux'
import { getModules } from '@valenced/modules/finders'
import { withName } from '@valenced/modules/finders/filters'
import { after, before } from '@valenced/patcher'
import type { AnyFunction } from '@valenced/utils/types'

type Cleanup = (...fns: Array<() => unknown>) => void
type LooseBefore = (
	parent: Record<string, AnyFunction>,
	key: string,
	hook: (args: any[]) => any,
) => () => void
type LooseAfter = (
	parent: Record<string, AnyFunction>,
	key: string,
	hook: (result: any) => any,
) => () => void

const beforeLoose = before as unknown as LooseBefore
const afterLoose = after as unknown as LooseAfter
const patched = new Set<AnyFunction>()

function store(name: string): any {
	try {
		return (Stores as unknown as Record<string, any>)[name]
	} catch {
		return undefined
	}
}

function hexColor(value: number): string {
	return `#${(value & 0xffffff).toString(16).padStart(6, '0')}`
}

function roleColorString(raw: any): string | undefined {
	try {
		const guildId = raw?.guildId ?? raw?.guild_id
		const authorId = raw?.author?.id ?? raw?.authorId
		if (!guildId || !authorId) return

		const member = store('GuildMemberStore')?.getMember?.(guildId, authorId)
		const direct = member?.colorString
		if (typeof direct === 'string' && direct) return direct

		const color = member?.colorRoleId
			? store('GuildStore')?.getGuild?.(guildId)?.roles?.[member.colorRoleId]
					?.color
			: undefined
		if (typeof color === 'number' && color !== 0) return hexColor(color)
	} catch {}
}

function resolveRowManager(exports: any): any {
	for (const candidate of [
		exports,
		exports?.default,
		exports?.RowManager,
		exports?.default?.RowManager,
	]) {
		if (
			candidate?.prototype &&
			typeof candidate.prototype.generate === 'function'
		)
			return candidate
	}
}

function install(exports: any, cleanup: Cleanup): void {
	const RowManager = resolveRowManager(exports)
	if (!RowManager) return

	const target = RowManager.prototype
	const original = target.generate as AnyFunction
	if (typeof original !== 'function' || patched.has(original)) return

	try {
		patched.add(original)
		let current: any
		const unBefore = beforeLoose(target, 'generate', (args: any[]) => {
			current = args?.[0]
			return args
		})
		const unAfter = afterLoose(target, 'generate', (result: any) => {
			const data = current
			current = undefined
			try {
				if (data?.rowType !== 1) return result
				const message = result?.message
				const raw = data?.message
				if (!message || typeof message !== 'object' || !raw) return result
				if ((message.type ?? raw?.type) !== 0) return result

				const color = roleColorString(raw)
				if (!color) return result

				// same fields discord uses for colored names
				message.shouldShowRoleOnName = true
				message.colorString = color
			} catch {}
			return result
		})
		cleanup(() => {
			patched.delete(original)
			unBefore()
			unAfter()
		})
	} catch {
		patched.delete(original)
	}
}

export default plugin({
	start({ cleanup }) {
		cleanup(
			getModules(withName('RowManager'), exports => install(exports, cleanup), {
				max: 5,
			}) as any,
		)
	},
})
