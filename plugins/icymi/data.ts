import { Stores } from '@valenced/discord/flux'

export interface MissedItem {
	guildId: string
	guildName: string
	channelId: string
	channelName: string
	mentions: number
	unread: boolean
}

function store(name: string): any {
	try {
		return (Stores as unknown as Record<string, any>)[name]
	} catch {
		return undefined
	}
}

function getGuilds(): any[] {
	const guildStore = store('GuildStore')
	const guilds = guildStore?.getGuilds?.()
	if (!guilds) return []
	if (Array.isArray(guilds)) return guilds
	if (typeof guilds === 'object') return Object.values(guilds)
	return []
}

function getChannels(guildId: string): any[] {
	const gcs = store('GuildChannelStore')
	// common shapes: getChannels(guildId).SELECTABLE / .channels / array
	const result = gcs?.getChannels?.(guildId)
	if (!result) return []
	if (Array.isArray(result)) return result
	const buckets = [
		result.SELECTABLE,
		result.VOCAL,
		result.channels,
		result.comparator ? null : null,
	].filter(Boolean)
	const out: any[] = []
	for (const bucket of buckets) {
		if (Array.isArray(bucket)) {
			for (const item of bucket) out.push(item?.channel ?? item?.record ?? item)
		}
	}
	if (out.length) return out
	// fallback: flat object values
	if (typeof result === 'object') {
		for (const value of Object.values(result)) {
			if (Array.isArray(value)) {
				for (const item of value as any[])
					out.push(item?.channel ?? item?.record ?? item)
			}
		}
	}
	return out
}

function readState() {
	return (
		store('ReadStateStore') ??
		store('GuildReadStateStore') ??
		store('UnreadChannelStore')
	)
}

function mentionCount(channelId: string): number {
	const rs = readState()
	try {
		const n =
			rs?.getMentionCount?.(channelId) ??
			rs?.getUnreadMentions?.(channelId) ??
			0
		return typeof n === 'number' && Number.isFinite(n) ? n : 0
	} catch {
		return 0
	}
}

function hasUnread(channelId: string): boolean {
	const rs = readState()
	try {
		return Boolean(
			rs?.hasUnread?.(channelId) ??
				rs?.hasRecentlyVisitedAndRead?.(channelId) === false,
		)
	} catch {
		return false
	}
}

export function collectMissed(opts: {
	showUnreads: boolean
	mentionsOnly: boolean
}): MissedItem[] {
	const items: MissedItem[] = []
	for (const guild of getGuilds()) {
		const guildId = String(guild?.id ?? '')
		if (!guildId) continue
		const guildName = String(guild?.name ?? 'Unknown server')
		for (const channel of getChannels(guildId)) {
			const channelId = String(channel?.id ?? '')
			if (!channelId) continue
			// skip categories
			if (channel?.type === 4) continue
			const mentions = mentionCount(channelId)
			const unread = hasUnread(channelId)
			if (mentions <= 0 && !unread) continue
			if (opts.mentionsOnly && mentions <= 0) continue
			if (!opts.showUnreads && mentions <= 0) continue
			items.push({
				guildId,
				guildName,
				channelId,
				channelName: String(channel?.name ?? 'unknown-channel'),
				mentions,
				unread,
			})
		}
	}
	// mentions first, then unread
	items.sort(
		(a, b) =>
			b.mentions - a.mentions ||
			Number(b.unread) - Number(a.unread) ||
			a.guildName.localeCompare(b.guildName),
	)
	return items
}

let selectChannelFn: ((...args: any[]) => void) | undefined

export function tryJumpToChannel(guildId: string, channelId: string): boolean {
	try {
		if (typeof selectChannelFn !== 'function') return false
		// discord has used both signatures across versions
		try {
			selectChannelFn(guildId, channelId)
			return true
		} catch {
			selectChannelFn({ guildId, channelId })
			return true
		}
	} catch {
		return false
	}
}

export function setSelectChannel(fn: any) {
	selectChannelFn = typeof fn === 'function' ? fn : undefined
}
