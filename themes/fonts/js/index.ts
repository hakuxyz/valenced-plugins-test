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
			families: Record<string, FontVariant[]>
		},
	): void
}

const Font = 'assets/fonts/md.ttf'
const Font2 = 'assets/fonts/md-2.ttf'

/** Discord asks for these family names. The style is part of the name. */
const Weights: Record<string, number> = {
	Normal: 400,
	Medium: 500,
	Semibold: 600,
	Bold: 700,
	ExtraBold: 800,
}

function familiesFor(path: string): Record<string, FontVariant[]> {
	const families: Record<string, FontVariant[]> = {}
	for (const [style, weight] of Object.entries(Weights))
		families[`ggsans-${style}`] = [
			{ path, weight },
			{ path, weight, italic: true },
		]
	return families
}

export default plugin({
	preInit(api) {
		const themes = (api as { themes?: ThemesApi }).themes
		if (!themes) return

		themes.registerGroup('custom', {
			name: 'Custom',
			description: 'Custom font packs',
		})
		themes.registerFontPack('custom', 'my-diary', {
			name: 'My diary',
			description: 'Replaces gg sans with My diary',
			families: familiesFor(Font),
		})
		themes.registerFontPack('custom', 'my-diary-2', {
			name: 'My diary 2.0',
			description: 'Replaces gg sans with My diary 2.0',
			families: familiesFor(Font2),
		})
	},
})
