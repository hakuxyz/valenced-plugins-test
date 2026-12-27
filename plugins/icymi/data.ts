import { Stores } from '@valenced/discord/flux'
import { lookupModule } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
import { isChannelShown, isServerShown, levelOf } from './shared'
import type { Level, Settings } from './shared'

export interface ImageRef {
	url: string
	width?: number
	height?: number
}

export interface Reaction {
	emoji: string
	/** custom emoji id, null for unicode emoji */
	id: string | null
	animated: boolean
	count: number
}

export interface MissedMessage {
	author: string
	content: string
	ageMs: number
	reactions: Reaction[]
	images: ImageRef[]
}

/** total reaction count, drives the "popular" headline */
export function reactionTotal(reactions: Reaction[]): number {
	return reactions.reduce((sum, reaction) => sum + reaction.count, 0)
}

export interface MissedItem {
	guildId: string
	guildName: string
	channelId: string
	channelName: string
	mentions: number
	unread: boolean
	level: Level
	/** only filled when discord already has the channel's messages cached */
	lastMessage?: MissedMessage
	/** cached messages that mention you, newest first, max 5 */
	mentionMessages?: MissedMessage[]
	guildIcon?: string
}

export interface GuildEntry {
	id: string
	name: string
}

export interface ChannelEntry {
	id: string
	name: string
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

/** cached messages of a channel, oldest first */
function channelMessages(channelId: string): any[] {
	try {
		const record = store('MessageStore')?.getMessages?.(channelId)
		const list =
			record?.toArray?.() ?? (Array.isArray(record) ? record : undefined)
		return Array.isArray(list) ? list : []
	} catch {
		return []
	}
}

/** image attachments and embed images of a message, max 3 */
function collectImages(msg: any): ImageRef[] {
	const out: ImageRef[] = []
	const add = (source: any) => {
		const url = String(source?.url ?? source ?? '')
		if (!/^https?:\/\//.test(url)) return
		if (out.some(image => image.url === url)) return
		out.push({
			url,
			width: Number(source?.width) || undefined,
			height: Number(source?.height) || undefined,
		})
	}
	try {
		const raw = msg?.attachments
		const attachments = Array.isArray(raw) ? raw : (raw?.toArray?.() ?? [])
		for (const attachment of attachments) {
			const type = String(attachment?.content_type ?? '')
			const url = String(attachment?.url ?? '')
			const isImage =
				type.startsWith('image/') ||
				/\.(png|jpe?g|gif|webp|avif)(\?|$)/i.test(url)
			if (isImage) add(attachment)
		}
	} catch {
		// no attachments we understand
	}
	try {
		const raw = msg?.embeds
		const embeds = Array.isArray(raw) ? raw : (raw?.toArray?.() ?? [])
		for (const embed of embeds) if (embed?.image?.url) add(embed.image)
	} catch {
		// no embeds we understand
	}
	return out.slice(0, 3)
}

function parseReactions(msg: any): Reaction[] {
	// the flux cache carries a list record, the rest api a plain array
	const raw = msg?.reactions
	const list: any[] = Array.isArray(raw) ? raw : (raw?.toArray?.() ?? [])
	const out: Reaction[] = []
	for (const reaction of list) {
		const emoji = reaction?.emoji
		const name = String(emoji?.name ?? '')
		const count = Number(reaction?.count) || 0
		if (name === '' || count <= 0) continue
		out.push({
			emoji: name,
			id: emoji?.id != null ? String(emoji.id) : null,
			animated: Boolean(emoji?.animated),
			count,
		})
	}
	return out
}

function toMissedMessage(msg: any): MissedMessage | undefined {
	try {
		const content = String(msg?.content ?? '')
		const images = collectImages(msg)
		// an image only message still deserves a card
		if (!content && images.length === 0) return
		// the flux cache carries ms, the rest api carries an iso string
		const raw = msg?.timestamp
		const stamp =
			typeof raw === 'string' ? Date.parse(raw) : Number(raw ?? Date.now())
		return {
			author: String(
				msg?.author?.globalName ?? msg?.author?.username ?? 'Someone',
			),
			content,
			ageMs: Math.max(
				0,
				Date.now() - (Number.isFinite(stamp) ? stamp : Date.now()),
			),
			reactions: parseReactions(msg),
			images,
		}
	} catch {
		return
	}
}

/** last cached message of a channel, undefined when discord has none in memory */
function lastMessage(channelId: string): MissedMessage | undefined {
	const list = channelMessages(channelId)
	return list.length ? toMissedMessage(list[list.length - 1]) : undefined
}

/** cached messages that mention the current user, newest first, max 5 */
function collectMentions(channelId: string): MissedMessage[] {
	try {
		const me = currentUser()
		if (!me) return []
		return parseMentionMessages(channelMessages(channelId), me)
	} catch {
		return []
	}
}

function currentUser(): string {
	return String(store('UserStore')?.getCurrentUser?.()?.id ?? '')
}

/** newest first, max 5; list must be oldest first */
function parseMentionMessages(list: any[], me: string): MissedMessage[] {
	const out: MissedMessage[] = []
	// mentions are recent, only walk the tail of the cache
	const start = Math.max(0, list.length - 200)
	for (let i = list.length - 1; i >= start && out.length < 5; i--) {
		const raw = list[i]?.mentions
		const mentions = Array.isArray(raw) ? raw : (raw?.toArray?.() ?? [])
		const hit = mentions.some(
			(user: any) =>
				String(typeof user === 'object' && user ? user.id : user) === me,
		)
		if (!hit) continue
		const parsed = toMissedMessage(list[i])
		if (parsed) out.push(parsed)
	}
	return out
}

/**
 * Reads a channel straight from discord's rest api. the flux cache only holds
 * channels the user actually opened, and the feed is mostly unopened ones.
 * the token stays in memory and goes to discord only, never to a log.
 */
async function fetchChannelMessages(
	channelId: string,
	limit: number,
): Promise<any[]> {
	const token = String(store('AuthenticationStore')?.getToken?.() ?? '')
	if (!token) throw new Error('no session token')
	const response = await fetch(
		`https://discord.com/api/v9/channels/${channelId}/messages?limit=${limit}`,
		{ headers: { Authorization: token } },
	)
	if (!response.ok) {
		// a channel we may not read is not a failure of the whole feed
		if (response.status === 403 || response.status === 404) return []
		throw new Error(`discord answered ${response.status}`)
	}
	const data = await response.json()
	return Array.isArray(data) ? data : []
}

/** fills a card's text and images from the api, undefined when nothing new */
export async function hydrateItem(
	item: MissedItem,
): Promise<MissedItem | undefined> {
	const raw = await fetchChannelMessages(item.channelId, 30)
	if (raw.length === 0) return
	// the api answers newest first, the cache is oldest first
	const list = raw.slice().reverse()
	const last = toMissedMessage(list[list.length - 1])
	const me = currentUser()
	const mentions = me ? parseMentionMessages(list, me) : []
	if (!last && mentions.length === 0) return
	return {
		...item,
		lastMessage: last ?? item.lastMessage,
		mentionMessages: mentions.length > 0 ? mentions : item.mentionMessages,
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

/** display name of a server, for the preferences header */
export function getGuildName(guildId: string): string {
	try {
		return String(
			store('GuildStore')?.getGuild?.(guildId)?.name ?? 'Unknown server',
		)
	} catch {
		return 'Unknown server'
	}
}

/** all servers, sorted by name, for the filters list */
export function listGuilds(): GuildEntry[] {
	return getGuilds()
		.map(g => ({
			id: String(g?.id ?? ''),
			name: String(g?.name ?? 'Unknown server'),
		}))
		.filter(g => g.id)
		.sort((a, b) => a.name.localeCompare(b.name))
}

// text, announcement and forum channels carry messages worth prefacing
const TEXT_CHANNEL_TYPES = new Set([0, 5, 15])

/** text channels of a server, for the channel preferences list */
export function listChannels(guildId: string): ChannelEntry[] {
	return getChannels(guildId)
		.filter(c => c && TEXT_CHANNEL_TYPES.has(Number(c.type)))
		.map(c => ({
			id: String(c?.id ?? ''),
			name: String(c?.name ?? 'unknown-channel'),
		}))
		.filter(c => c.id)
		.sort((a, b) => a.name.localeCompare(b.name))
}

const DAY = 86_400_000

const rankOf = (level: Level) =>
	level === 'more' ? 2 : level === 'less' ? 0 : 1

export function collectMissed(opts: Settings): MissedItem[] {
	const items: MissedItem[] = []
	for (const guild of getGuilds()) {
		const guildId = String(guild?.id ?? '')
		if (!guildId) continue
		if (!isServerShown(opts, guildId)) continue
		const guildName = String(guild?.name ?? 'Unknown server')
		for (const channel of getChannels(guildId)) {
			const channelId = String(channel?.id ?? '')
			if (!channelId) continue
			// skip categories
			if (channel?.type === 4) continue
			if (!isChannelShown(opts, channelId)) continue
			const level = levelOf(opts, guildId, channelId)
			const mentions = mentionCount(channelId)
			const unread = hasUnread(channelId)
			// 'less' keeps mentions only, quiet channels only surface at 'more'
			if (level === 'less' && mentions <= 0) continue
			if (opts.showMentionsOnly && mentions <= 0) continue
			if (!opts.showUnreads && mentions <= 0) continue
			const visible = mentions > 0 || unread
			if (!visible && level !== 'more') continue
			const message = lastMessage(channelId)
			// a 'more' channel needs something recent to show
			if (!visible && (!message || message.ageMs >= DAY)) continue
			items.push({
				guildId,
				guildName,
				channelId,
				channelName: String(channel?.name ?? 'unknown-channel'),
				mentions,
				unread,
				level,
				lastMessage: message,
				mentionMessages: mentions > 0 ? collectMentions(channelId) : undefined,
				guildIcon: guildIcon(guildId),
			})
		}
	}
	// mentions first, then unread, then the level the user asked for
	items.sort(
		(a, b) =>
			b.mentions - a.mentions ||
			Number(b.unread) - Number(a.unread) ||
			rankOf(b.level) - rankOf(a.level) ||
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
