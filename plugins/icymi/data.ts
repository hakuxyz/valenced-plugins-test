import { Stores } from '@valenced/discord/flux'
import { lookupModule } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
import type { Settings } from './shared'

export interface MissedMessage {
	author: string
	content: string
	ageMs: number
}

export interface MissedItem {
	guildId: string
	guildName: string
	channelId: string
	channelName: string
	mentions: number
	unread: boolean
	/** only filled when discord already has the channel's messages cached */
	lastMessage?: MissedMessage
	guildIcon?: string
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

/** last cached message of a channel, undefined when discord has none in memory */
function lastMessage(channelId: string): MissedMessage | undefined {
	try {
		const record = store('MessageStore')?.getMessages?.(channelId)
		const list =
			record?.toArray?.() ?? (Array.isArray(record) ? record : undefined)
		const msg = list?.[list.length - 1]
		const content = String(msg?.content ?? '')
		if (!content) return
		return {
			author: String(
				msg?.author?.globalName ?? msg?.author?.username ?? 'Someone',
			),
			content,
			ageMs: Math.max(0, Date.now() - Number(msg?.timestamp ?? Date.now())),
		}
	} catch {
		return
	}
}

function guildIcon(guildId: string): string | undefined {
	try {
		// documented discord cdn shape, no module lookup needed
		const hash = store('GuildStore')?.getGuild?.(guildId)?.icon
		if (typeof hash !== 'string' || !hash) return
		const ext = hash.startsWith('a_') ? 'gif' : 'png'
		return `https://cdn.discordapp.com/icons/${guildId}/${hash}.${ext}?size=128`
	} catch {
		return
	}
}

export function formatAge(ms: number): string {
	const minutes = Math.floor(ms / 60_000)
	if (minutes < 1) return 'now'
	if (minutes < 60) return `${minutes}m`
	const hours = Math.floor(minutes / 60)
	if (hours < 24) return `${hours}h`
	return `${Math.floor(hours / 24)}d`
}

export function collectMissed(opts: Settings): MissedItem[] {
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
			if (opts.showMentionsOnly && mentions <= 0) continue
			if (!opts.showUnreads && mentions <= 0) continue
			items.push({
				guildId,
				guildName,
				channelId,
				channelName: String(channel?.name ?? 'unknown-channel'),
				mentions,
				unread,
				lastMessage: lastMessage(channelId),
				guildIcon: guildIcon(guildId),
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

type TransitionModule = {
	transitionToGuild: (guildId: string, channelId?: string) => void
}

/** same entry point discord uses for its own jump links (youbar-plus pattern) */
export function jumpToChannel(guildId: string, channelId: string): boolean {
	try {
		const mod = lookupModule(
			withProps<TransitionModule>('transitionToGuild'),
		)[0]
		if (!mod) return false
		mod.transitionToGuild(guildId, channelId)
		return true
	} catch {
		return false
	}
}
