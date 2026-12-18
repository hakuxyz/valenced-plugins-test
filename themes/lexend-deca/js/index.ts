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

const Font = 'assets/fonts/LexendDeca.ttf'

// variable font: the weight lives on the wght axis
const variants = (weight: number): FontVariant[] => [
	{ path: Font, weight, axes: { wght: weight } },
	{ path: Font, weight, italic: true, axes: { wght: weight } },
]

const families: Record<string, FontVariant[]> = {}
for (const [style, weight] of Object.entries({
	Normal: 400,
	Medium: 500,
	Semibold: 600,
	Bold: 700,
	ExtraBold: 800,
})) {
	families[`ggsans-${style}`] = variants(weight)
	families[`NotoSans-${style}`] = variants(weight)
}
families['ggmono-Normal'] = variants(400)
families['ggmono-Bold'] = variants(700)
families['SourceCodePro'] = variants(400)
families['SourceCodePro-Normal'] = variants(400)
families['SourceCodePro-Bold'] = variants(700)

export default plugin({
	preInit(api) {
		const themes = (api as { themes?: ThemesApi }).themes
		if (!themes) return

		themes.registerGroup('lexend-deca', {
			name: 'Lexend Deca',
			description: 'Lexend Deca font pack',
		})
		themes.registerFontPack('lexend-deca', 'lexend-deca', {
			name: 'Lexend Deca',
			description: 'Replaces Discord fonts with Lexend Deca',
			families,
		})
	},
})
