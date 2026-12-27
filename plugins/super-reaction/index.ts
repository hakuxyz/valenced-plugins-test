import { ToastActionCreators } from '@valenced/discord/actions'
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
function forceBurst(args: any[]): any[] {
	const next = [...args]

	// single object arg: { channelId, messageId, emoji, burst, ... }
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

	// common shape: (channelId, messageId, emoji, location, options/burst)
	const last = next[next.length - 1]
	if (last && typeof last === 'object' && !Array.isArray(last)) {
		if (last.burst === true || last.reactionType === 1) return args
		next[next.length - 1] = { ...last, burst: true, reactionType: 1 }
		return next
	}

	// some builds pass burst as a separate arg
	for (let i = 3; i < next.length; i++) {
		if (typeof next[i] === 'boolean') {
			if (next[i] === true) return args
			next[i] = true
			return next
		}
	}

	return args
}

function patchAddReaction(cleanup: Cleanup, mod: any, name: string): void {
	const fn = mod?.[name]
	if (typeof fn !== 'function') return
	cleanup(
		insteadLoose(mod, name, (args, original) => {
			try {
				return original(...forceBurst(args))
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
		// module usually exports addReaction/removeReaction together
		cleanup(
			getModules(
				withProps('addReaction', 'removeReaction'),
				(mod: any) => {
					patchAddReaction(cleanup, mod, 'addReaction')
					patchAddReaction(cleanup, mod, 'addBurstReaction')
				},
				{ max: 10 },
			) as any,
		)
		// some builds expose it under a different module shape
		cleanup(
			getModules(
				withProps('addReaction'),
				(mod: any) => {
					if (typeof mod?.removeReaction === 'function') return
					patchAddReaction(cleanup, mod, 'addReaction')
				},
				{ max: 10 },
			) as any,
		)
		toast(`Super Reaction: hooked ${patched}`)
	},
})
