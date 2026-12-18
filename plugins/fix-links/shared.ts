export const PLATFORM_KEYS = [
	'twitter',
	'x',
	'tiktok',
	'bluesky',
	'instagram',
	'reddit',
	'threads',
	'pixiv',
	'deviantart',
] as const

export type PlatformKey = (typeof PLATFORM_KEYS)[number]

export interface PlatformSetting {
	enabled: boolean
	domain: string
}

// a link rule someone added themselves in settings
export interface CustomPlatform {
	id: string
	label: string
	source: string
	defaultDomain: string
	domain: string
	enabled: boolean
}

export interface Settings {
	enabled: boolean
	rewriteEdits: boolean
	platforms: Record<PlatformKey, PlatformSetting>
	custom: CustomPlatform[]
}

export interface PlatformInfo {
	key: PlatformKey
	label: string
	source: string
	defaultDomain: string
}

export const PLATFORM_MAP: Record<PlatformKey, PlatformInfo> = {
	twitter: {
		key: 'twitter',
		label: 'Twitter',
		source: 'twitter.com links',
		defaultDomain: 'fxtwitter.com',
	},
	x: {
		key: 'x',
		label: 'X',
		source: 'x.com links',
		defaultDomain: 'fixupx.com',
	},
	tiktok: {
		key: 'tiktok',
		label: 'TikTok',
		source: 'tiktok.com, vm.tiktok.com and vt.tiktok.com links',
		defaultDomain: 'tnktok.com',
	},
	bluesky: {
		key: 'bluesky',
		label: 'Bluesky',
		source: 'bsky.app links',
		defaultDomain: 'fxbsky.app',
	},
	instagram: {
		key: 'instagram',
		label: 'Instagram',
		source: 'instagram.com links',
		defaultDomain: 'oginstagram.com',
	},
	reddit: {
		key: 'reddit',
		label: 'Reddit',
		source: 'reddit.com links',
		defaultDomain: 'redditez.com',
	},
	threads: {
		key: 'threads',
		label: 'Threads',
		source: 'threads.net and threads.com links',
		defaultDomain: 'fixthreads.net',
	},
	pixiv: {
		key: 'pixiv',
		label: 'Pixiv',
		source: 'pixiv.net links',
		defaultDomain: 'phixiv.net',
	},
	deviantart: {
		key: 'deviantart',
		label: 'DeviantArt',
		source: 'deviantart.com /art/ links',
		defaultDomain: 'fixdeviantart.com',
	},
}

export const PLATFORMS: PlatformInfo[] = PLATFORM_KEYS.map(
	key => PLATFORM_MAP[key],
)

function setting(enabled: boolean, domain: string): PlatformSetting {
	return { enabled, domain }
}

export const DefaultSettings: Settings = {
	enabled: true,
	rewriteEdits: true,
	platforms: {
		twitter: setting(true, 'fxtwitter.com'),
		x: setting(true, 'fixupx.com'),
		tiktok: setting(true, 'tnktok.com'),
		bluesky: setting(true, 'fxbsky.app'),
		instagram: setting(true, 'oginstagram.com'),
		reddit: setting(true, 'redditez.com'),
		threads: setting(false, 'fixthreads.net'),
		pixiv: setting(false, 'phixiv.net'),
		deviantart: setting(true, 'fixdeviantart.com'),
	},
	custom: [],
}

export function mergeSettings(value?: Partial<Settings> | null): Settings {
	const saved = value ?? {}
	const platforms = { ...DefaultSettings.platforms }

	for (const key of PLATFORM_KEYS) {
		const current = saved.platforms?.[key]
		platforms[key] = { ...DefaultSettings.platforms[key], ...(current ?? {}) }
		if (
			key === 'instagram' &&
			platforms[key].domain.trim() === 'ddinstagram.com'
		)
			platforms[key].domain = DefaultSettings.platforms.instagram.domain
	}

	const custom: CustomPlatform[] = []
	for (const entry of saved.custom ?? []) {
		const label = entry?.label?.trim() ?? ''
		const source = parseSourceHost(entry?.source)
		const domain = entry?.domain ?? ''
		const fallback = entry?.defaultDomain?.trim() ? entry.defaultDomain : domain
		if (!label || !source || !normalizeReplacement(domain, fallback)) continue
		custom.push({
			id: entry.id?.trim() ? entry.id : `${source}-${label}`,
			label,
			source,
			defaultDomain: fallback.trim(),
			domain,
			enabled: entry.enabled !== false,
		})
	}

	return { ...DefaultSettings, ...saved, platforms, custom }
}

export interface Replacement {
	origin: string
	prefix: string
	host: string
}

/**
 * Accepts a bare domain, a full URL, or an instance URL with a path prefix.
 * Query strings and fragments are ignored because link fixers expect the
 * original post path to be appended.
 */
export function normalizeReplacement(
	raw: string | undefined,
	fallback: string,
): Replacement | undefined {
	const value = (raw ?? '').trim() || fallback.trim()
	if (!value) return undefined

	let parsed: URL
	try {
		parsed = new URL(value)
	} catch {
		try {
			parsed = new URL(`https://${value}`)
		} catch {
			return undefined
		}
	}

	if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')
		return undefined
	if (parsed.username || parsed.password) return undefined

	const host = parsed.hostname.toLowerCase().replace(/\.$/, '')
	if (!host) return undefined

	const prefix = parsed.pathname.replace(/\/+$/, '')
	if (prefix.includes('..') || prefix.includes('//')) return undefined

	return { origin: parsed.origin, prefix, host }
}

// gets the domain out of whatever was typed (bare domain or full link)
export function parseSourceHost(raw: string | undefined): string | undefined {
	const host = normalizeReplacement(raw, '')?.host
	return host?.includes('.') ? host : undefined
}

// turns the form fields into an entry, undefined if anything's off
export function makeCustomPlatform(
	id: string,
	label: string,
	source: string,
	domain: string,
): CustomPlatform | undefined {
	const name = label.trim()
	const host = parseSourceHost(source)
	const fix = domain.trim()
	if (!id.trim() || !name || !host || !normalizeReplacement(fix, ''))
		return undefined
	return {
		id: id.trim(),
		label: name,
		source: host,
		defaultDomain: fix,
		domain: fix,
		enabled: true,
	}
}

function isHost(host: string, exact: string): boolean {
	const value = host.toLowerCase().replace(/\.$/, '')
	return value === exact || value.endsWith(`.${exact}`)
}

function preservedTikTokSubdomain(host: string): string | undefined {
	const value = host.toLowerCase().replace(/\.$/, '')
	if (value === 'vm.tiktok.com' || value.endsWith('.vm.tiktok.com')) return 'vm'
	if (value === 'vt.tiktok.com' || value.endsWith('.vt.tiktok.com')) return 'vt'
	return undefined
}

export function matchesPlatform(
	host: string,
	key: PlatformKey,
	pathname?: string,
): boolean {
	switch (key) {
		case 'twitter':
			return isHost(host, 'twitter.com')
		case 'x':
			return isHost(host, 'x.com')
		case 'tiktok':
			return isHost(host, 'tiktok.com')
		case 'bluesky':
			return isHost(host, 'bsky.app')
		case 'instagram':
			return isHost(host, 'instagram.com')
		case 'reddit':
			return isHost(host, 'reddit.com')
		case 'threads':
			return isHost(host, 'threads.net') || isHost(host, 'threads.com')
		case 'pixiv':
			return isHost(host, 'pixiv.net')
		case 'deviantart':
			return (
				isHost(host, 'deviantart.com') &&
				(pathname === undefined || /(?:^|\/)art(?:\/|$)/i.test(pathname))
			)
	}
}

const URL_PATTERN = /\b(https?:\/\/)([^\s<>"'`]+)/gi
const TRAILING_PUNCTUATION = /[.,;:!)\]}]+$/

/** Platforms whose links only ever carry tracking query strings. */
const STRIP_QUERY = new Set<PlatformKey>(['twitter', 'x'])

export function rewriteContent(content: string, settings: Settings): string {
	if (!settings.enabled || !content.includes('://')) return content

	const active = PLATFORM_KEYS.filter(key => settings.platforms[key]?.enabled)

	const activeCustoms = (settings.custom ?? []).flatMap(entry => {
		if (!entry.enabled) return []
		const source = parseSourceHost(entry.source)
		const replacement = normalizeReplacement(entry.domain, entry.defaultDomain)
		return source && replacement ? [{ source, replacement }] : []
	})
	const customFixHosts = new Set<string>()
	for (const entry of settings.custom ?? [])
		for (const raw of [entry.domain, entry.defaultDomain]) {
			const replacement = normalizeReplacement(raw, '')
			if (replacement) customFixHosts.add(replacement.host)
		}

	const replacements = new Map<PlatformKey, Replacement>()
	const fixedHosts = new Map<string, PlatformKey>()

	for (const key of PLATFORM_KEYS) {
		const info = PLATFORM_MAP[key]
		try {
			fixedHosts.set(new URL(`https://${info.defaultDomain}`).hostname, key)
		} catch {}

		const replacement = normalizeReplacement(
			settings.platforms[key]?.domain,
			info.defaultDomain,
		)
		if (!replacement) continue

		fixedHosts.set(replacement.host, key)
		if (settings.platforms[key]?.enabled) replacements.set(key, replacement)
	}

	// Community fixer we never rewrite, only clean.
	fixedHosts.set('vxtwitter.com', 'twitter')

	if (replacements.size === 0 && activeCustoms.length === 0) return content

	const cleaned = (url: URL, suffix: string): string => {
		url.search = ''
		return `${url}${suffix}`
	}

	return content.replace(URL_PATTERN, match => {
		let candidate = match
		let suffix = ''
		const trailing = candidate.match(TRAILING_PUNCTUATION)?.[0]
		if (trailing) {
			suffix = trailing
			candidate = candidate.slice(0, -trailing.length)
		}

		let url: URL
		try {
			url = new URL(candidate)
		} catch {
			return match
		}

		if (url.protocol !== 'http:' && url.protocol !== 'https:') return match

		const host = url.hostname.toLowerCase().replace(/\.$/, '')

		const fixedKey = fixedHosts.get(host)
		if (fixedKey !== undefined) {
			return active.includes(fixedKey) && STRIP_QUERY.has(fixedKey)
				? cleaned(url, suffix)
				: match
		}
		if (customFixHosts.has(host)) return match

		const platform = active.find(key =>
			matchesPlatform(host, key, url.pathname),
		)
		const custom = platform
			? undefined
			: activeCustoms.find(entry => isHost(host, entry.source))
		if (!platform && !custom) return match

		const replacement = platform
			? replacements.get(platform)
			: custom?.replacement
		if (!replacement) return match

		const strip = platform ? STRIP_QUERY.has(platform) : false
		let origin = replacement.origin
		let targetHost = replacement.host

		if (platform === 'tiktok') {
			const preserved = preservedTikTokSubdomain(host)
			if (preserved) {
				try {
					const rewritten = new URL(replacement.origin)
					rewritten.hostname = `${preserved}.${replacement.host}`
					origin = rewritten.origin
					targetHost = rewritten.hostname
				} catch {}
			}
		}

		if (targetHost === host) return strip ? cleaned(url, suffix) : match

		const path =
			url.pathname === '/' && replacement.prefix === '' ? '' : url.pathname
		const query = strip ? url.hash : `${url.search}${url.hash}`
		return `${origin}${replacement.prefix}${path}${query}${suffix}`
	})
}
