export interface Settings {
	enabled: boolean
	speed: number
}

export const DefaultSettings: Settings = {
	enabled: true,
	speed: 1,
}

export function mergeSettings(value?: Partial<Settings> | null): Settings {
	return { ...DefaultSettings, ...(value ?? {}) }
}
