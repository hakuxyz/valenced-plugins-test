export interface Settings {
	showUnreads: boolean
	showMentionsOnly: boolean
}

export const DefaultSettings: Settings = {
	showUnreads: true,
	showMentionsOnly: false,
}

export function mergeSettings(value?: Partial<Settings> | null): Settings {
	return { ...DefaultSettings, ...(value ?? {}) }
}

// snapshot of storage, so the feed screen can read without an api handle
let cache: Partial<Settings> | undefined

export function setSettingsCache(value?: Partial<Settings> | null) {
	cache = value ?? undefined
}

export function currentSettings(): Settings {
	return mergeSettings(cache)
}
