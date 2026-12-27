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

// burst is reaction type 1 on mobile; normal is 0/undefined
function forceBurst(args: any[]): any[] {
	const next = [...args]

	// common shape: (channelId, messageId, emoji, location, options)
	const last = next[next.length - 1]
	if (last && typeof last === 'object' && !Array.isArray(last)) {
		if (last.burst === true || last.reactionType === 1) return args
		next[next.length - 1] = { ...last, burst: true, reactionType: 1 }
		return next
	}

	// some builds pass burst as a separate arg
	if (next.length >= 5 && typeof next[4] === 'boolean') {
		if (next[4] === true) return args
		next[4] = true
		return next
	}

	return args
}

function patchAddReaction(cleanup: Cleanup, mod: any): void {
	const fn = mod?.addReaction
	if (typeof fn !== 'function') return
	cleanup(
		insteadLoose(mod, 'addReaction', (args, original) => {
			try {
				return original(...forceBurst(args))
			} catch {
				return original(...args)
			}
		}),
	)
}

export default plugin({
	start({ cleanup }) {
		// module usually exports addReaction/removeReaction together
		cleanup(
			getModules(
				withProps('addReaction', 'removeReaction'),
				(mod: any) => patchAddReaction(cleanup, mod),
				{ max: 5 },
			) as any,
		)
	},
})
