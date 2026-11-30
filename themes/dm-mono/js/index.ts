interface FontVariant {
	path: string
	weight?: number
	italic?: boolean
	axes?: Record<string, number>
}

interface ThemesApi {
	registerGroup(id: string, group: { name: string; description?: string }): void
	registerFontPack(
		groupId: string,
		packId: string,
		pack: {
			name: string
			description?: string
			families: Record<string, FontVariant[] | 'system-ui'>
		},
	): void
}

const Regular = 'assets/fonts/DMMono-Regular.ttf'
const Italic = 'assets/fonts/DMMono-Italic.ttf'
const Medium = 'assets/fonts/DMMono-Medium.ttf'
const MediumItalic = 'assets/fonts/DMMono-MediumItalic.ttf'

const normal: FontVariant[] = [
	{ path: Regular, weight: 400 },
	{ path: Italic, weight: 400, italic: true },
]

const bold: FontVariant[] = [
	{ path: Medium, weight: 700 },
	{ path: MediumItalic, weight: 700, italic: true },
]

export default plugin({
	preInit(api) {
		const themes = (api as { themes?: ThemesApi }).themes
		if (!themes) return

		themes.registerGroup('dm-mono', {
			name: 'DM Mono',
			description: 'DM Mono monospace font pack',
		})
		themes.registerFontPack('dm-mono', 'dm-mono', {
			name: 'DM Mono',
			description: 'Replaces Discord monospace fonts with DM Mono',
			families: {
				'ggmono-Normal': normal,
				'ggmono-Bold': bold,
				'SourceCodePro': normal,
				'SourceCodePro-Normal': normal,
				'SourceCodePro-Bold': bold,
			},
		})
	},
})
