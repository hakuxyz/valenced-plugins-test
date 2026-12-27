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
