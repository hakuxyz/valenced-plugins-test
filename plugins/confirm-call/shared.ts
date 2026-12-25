export type CallMode = 'confirm' | 'block' | 'off'

export interface Settings {
	mode: CallMode
}

export const DefaultSettings: Settings = {
	mode: 'confirm',
}

export function mergeSettings(value?: Partial<Settings> | null): Settings {
	return { ...DefaultSettings, ...(value ?? {}) }
}
