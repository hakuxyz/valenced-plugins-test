export const ZOOM_LEVELS = [2, 3, 4] as const
export type ZoomLevel = (typeof ZOOM_LEVELS)[number]

export const LENS_SIZES = [140, 200, 280] as const
export type LensSize = (typeof LENS_SIZES)[number]

export interface Settings {
	enabled: boolean
	zoom: ZoomLevel
	lensSize: LensSize
}

export const DefaultSettings: Settings = {
	enabled: true,
	zoom: 2,
	lensSize: 200,
}

export function mergeSettings(value?: Partial<Settings> | null): Settings {
	return { ...DefaultSettings, ...(value ?? {}) }
}
