import { expect, mock, test } from 'bun:test'

const calls: unknown[][] = []
const original = (...args: unknown[]) => {
	calls.push(args)
	return 'original'
}

mock.module('react', () => ({ createElement: () => null }))
mock.module('@valenced/discord/actions', () => ({
	ActionSheetActionCreators: {
		openLazy: original,
		hideActionSheet() {},
	},
}))
mock.module('@valenced/discord/design', () => ({
	Design: {
		ActionSheet: () => null,
		ActionSheetRow: Object.assign(() => null, { Group: () => null }),
	},
}))
mock.module('@valenced/modules/finders', () => ({
	lookupModule: () => ({ getUser: () => ({ username: 'rosie' }) }),
}))
mock.module('@valenced/modules/finders/filters', () => ({ withProps: () => ({}) }))
mock.module('./logger', () => ({
	getRemovers: () => [{ userId: '1', deletedAt: 1000, reaction: {} }],
}))

const { ActionSheetActionCreators: Actions } = await import(
	'@valenced/discord/actions'
)
const { patchReactionActionSheet } = await import('./menu')

test('swaps openLazy, builds a remover sheet, and restores the original', async () => {
	const restore = patchReactionActionSheet(() => {})
	expect(Actions.openLazy).not.toBe(original)

	const result = await Actions.openLazy(
		Promise.resolve({ default: () => null }),
		'MessageReactions',
		{ messageId: 'm', emoji: { id: '1' } },
	)
	expect(result).toBe('original')
	expect(calls).toHaveLength(1)
	const [sheet, key, props] = calls[0] as [Promise<any>, string, any]
	expect(key).toBe('MessageReactions')
	expect(props.messageId).toBe('m')
	expect(typeof (await sheet).default).toBe('function')

	restore()
	expect(Actions.openLazy).toBe(original)
})
