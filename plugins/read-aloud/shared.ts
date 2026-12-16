export type ReadMode = 'off' | 'all' | 'mentions'

export interface Settings {
	mode: ReadMode
}

export const DefaultSettings: Settings = { mode: 'off' }

export function cleanForSpeech(text: string): string {
	return text
		.replace(/https?:\/\/\S+/g, 'link')
		.replace(/[#>*_`~|]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
		.slice(0, 400)
}
