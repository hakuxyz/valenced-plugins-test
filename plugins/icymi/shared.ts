export type Level = 'less' | 'as-is' | 'more'

export const LEVELS: Level[] = ['less', 'as-is', 'more']

export const LEVEL_LABEL: Record<Level, string> = {
	less: 'See Less',
	'as-is': 'Good As Is',
	more: 'See More!',
}

export interface Settings {
	showUnreads: boolean
	showMentionsOnly: boolean
	/** per server overrides, absent means "good as is" / shown */
	serverLevels?: Record<string, Level>
	serverEnabled?: Record<string, boolean>
	channelLevels?: Record<string, Level>
	channelEnabled?: Record<string, boolean>
}

export const DefaultSettings: Settings = {
	showUnreads: true,
	showMentionsOnly: false,
}

export function mergeSettings(value?: Partial<Settings> | null): Settings {
	return { ...DefaultSettings, ...(value ?? {}) }
}

/** channel level wins over the server level */
export function levelOf(
	settings: Settings,
	guildId: string,
	channelId: string,
): Level {
	return (
		settings.channelLevels?.[channelId] ??
		settings.serverLevels?.[guildId] ??
		'as-is'
	)
}

export function serverLevel(settings: Settings, guildId: string): Level {
	return settings.serverLevels?.[guildId] ?? 'as-is'
}

export function isServerShown(settings: Settings, guildId: string): boolean {
	return settings.serverEnabled?.[guildId] ?? true
}

export function isChannelShown(settings: Settings, channelId: string): boolean {
	return settings.channelEnabled?.[channelId] ?? true
}

// snapshot of storage, so the feed screen can read without an api handle
let cache: Partial<Settings> | undefined

export function setSettingsCache(value?: Partial<Settings> | null) {
	cache = value ?? undefined
}

export function currentSettings(): Settings {
	return mergeSettings(cache)
}

// the settings panel owns storage; sheets and screens write through this
let writer: ((patch: Partial<Settings>) => void) | undefined

export function setSettingsWriter(fn?: (patch: Partial<Settings>) => void) {
	writer = fn
}

export function patchSettings(patch: Partial<Settings>) {
	writer?.(patch)
}
