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

const Font = 'assets/fonts/VCR_OSD_MONO_1.001.ttf'

const normal: FontVariant[] = [
	{ path: Font, weight: 400 },
	{ path: Font, weight: 400, italic: true },
]

const bold: FontVariant[] = [
	{ path: Font, weight: 700 },
	{ path: Font, weight: 700, italic: true },
]

export default plugin({
	preInit(api) {
		const themes = (api as { themes?: ThemesApi }).themes
		if (!themes) return

		themes.registerGroup('vcr-osd-mono', {
			name: 'VCR OSD Mono',
			description: 'VCR OSD Mono font pack',
		})
		themes.registerFontPack('vcr-osd-mono', 'vcr-osd-mono', {
			name: 'VCR OSD Mono',
			description: 'Replaces Discord monospace fonts with VCR OSD Mono',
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
