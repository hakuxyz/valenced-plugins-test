import { ToastActionCreators } from '@valenced/discord/actions'
import { onFluxEventDispatched } from '@valenced/discord/flux'
import { getModules } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
import { instead } from '@valenced/patcher'
import type { AnyFunction } from '@valenced/utils/types'

type Cleanup = (...fns: Array<() => unknown>) => void
type LooseInstead = (
	parent: Record<string, AnyFunction>,
	key: string,
	hook: (args: any[], original: AnyFunction) => any,
) => () => void

const insteadLoose = instead as unknown as LooseInstead
let patched = 0

function toast(text: string): void {
	try {
		ToastActionCreators.open('hakuxyz-super-reaction', { text, duration: 2500 })
	} catch {}
}

// burst is reaction type 1 on mobile; normal is 0/undefined
function forceBurstArgs(args: any[]): any[] {
	const next = [...args]
	if (
		next.length === 1 &&
		next[0] &&
		typeof next[0] === 'object' &&
		!Array.isArray(next[0])
	) {
		const o = next[0]
		if (o.burst === true || o.reactionType === 1 || o.isBurstReaction === true)
			return args
		next[0] = { ...o, burst: true, reactionType: 1, isBurstReaction: true }
		return next
	}
	const last = next[next.length - 1]
	if (last && typeof last === 'object' && !Array.isArray(last)) {
		if (last.burst === true || last.reactionType === 1) return args
		next[next.length - 1] = { ...last, burst: true, reactionType: 1 }
		return next
	}
	for (let i = 3; i < next.length; i++) {
		if (typeof next[i] === 'boolean') {
			if (next[i] === true) return args
			next[i] = true
			return next
		}
	}
	return args
}

function patchFn(cleanup: Cleanup, mod: any, name: string): void {
	const fn = mod?.[name]
	if (typeof fn !== 'function') return
	cleanup(
		insteadLoose(mod, name, (args, original) => {
			try {
				return original(...forceBurstArgs(args))
			} catch {
				return original(...args)
			}
		}),
	)
	patched++
}

export default plugin({
	start({ cleanup }) {
		patched = 0

		// try known action names (may be minified away on this build)
		for (const names of [
			['addReaction', 'removeReaction'],
			['addReaction'],
			['addBurstReaction'],
		]) {
			cleanup(
				getModules(
					withProps(...(names as [string, ...string[]])),
					(mod: any) => {
						for (const n of names) patchFn(cleanup, mod, n)
					},
					{ max: 10 },
				) as any,
			)
		}

		// fallback: flip optimistic add dispatches to burst
		cleanup(
			onFluxEventDispatched('MESSAGE_REACTION_ADD', (payload: any) => {
				try {
					if (!payload || payload.reactionType === 1 || payload.burst)
						return payload
					// only touch local/optimistic adds, not server echoes
					if (payload.optimistic === false) return payload
					payload.reactionType = 1
					payload.burst = true
					return payload
				} catch {
					return payload
				}
			}),
		)

		toast(`Super Reaction: hooked ${patched}`)
	},
})
