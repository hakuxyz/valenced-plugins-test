import { expect, mock, test } from 'bun:test'

const blocked = new Set(['222'])

mock.module('@valenced/discord/flux', () => ({
	getStore: () => () => {},
	Stores: {
		get RelationshipStore() {
			return {
				isBlocked: (id: string) => blocked.has(id),
				isIgnored: () => false,
			}
		},
	},
}))
mock.module('@valenced/json-storage', () => ({
	JsonStorageUpdateMode: { Load: 0 },
}))
mock.module('@valenced/patcher', () => ({ instead: () => () => {} }))
mock.module('./settings', () => ({ default: () => null }))

;(globalThis as any).plugin = (options: any) => options

const { filterMemberProps, filterRows } = await import('./index')
const storage = { cache: { blocked: true, ignored: false } }

function header(id: string, count: number) {
	return { type: 1, group: { id }, count }
}

function member(id: string) {
	return { userId: id, user: { id } }
}

test('keeps the whole list when nothing is hidden', () => {
	const rows = [header('a', 1), member('111')]
	expect(filterRows(rows, storage)).toBe(rows)
})

test('drops only the hidden member from a mixed group', () => {
	const rows = [header('a', 2), member('111'), member('222')]
	const result = filterRows(rows, storage)
	expect(result).toHaveLength(2)
	expect(result[1].userId).toBe('111')
	expect(result[0].count).toBe(1)
})

test('zeroes a group header whose only member is hidden', () => {
	const rows = [header('a', 1), member('222'), header('b', 1), member('111')]
	const result = filterRows(rows, storage)
	expect(result).toHaveLength(3)
	expect(result[0].group.id).toBe('a')
	expect(result[0].count).toBe(0)
	expect(result[2].userId).toBe('111')
})

test('zeroes a group header while more members are still loading', () => {
	// count says 2, only the hidden member is rendered so far
	const rows = [header('a', 2), member('222')]
	const result = filterRows(rows, storage)
	expect(result).toHaveLength(1)
	expect(result[0].group.id).toBe('a')
	expect(result[0].count).toBe(0)
})

test('keeps a group header when a row without a user id stays', () => {
	const rows = [header('a', 2), member('222'), { type: 0, label: 'invite' }]
	const result = filterRows(rows, storage)
	expect(result).toHaveLength(2)
	expect(result[0].group.id).toBe('a')
	expect(result[1].label).toBe('invite')
})

test('zeroes empty groups from props but keeps populated ones', () => {
	const props = {
		rows: [header('a', 1), member('222'), header('b', 1), member('111')],
		groups: [header('a', 1), header('b', 1)],
	}
	const result = filterMemberProps([], props, storage)
	expect(result.groups).toHaveLength(2)
	expect(result.groups[0].group.id).toBe('a')
	expect(result.groups[0].count).toBe(0)
	expect(result.groups[1].count).toBe(1)
	expect(result.rows).toHaveLength(3)
})
