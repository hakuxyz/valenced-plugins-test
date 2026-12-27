import { materialIcons } from './icons'

interface ThemesApi {
	registerGroup(id: string, group: { name: string; description?: string }): void
	registerIconPack(
		groupId: string,
		packId: string,
		pack: {
			name: string
			description?: string
			icons: Record<string, string>
		},
	): void
}

export default plugin({
	preInit(api) {
		const themes = (api as { themes?: ThemesApi }).themes
		if (!themes) return

		themes.registerGroup('material3', {
			name: 'Material 3',
			description: 'Material Symbols icon packs',
		})
		themes.registerIconPack('material3', 'filled', {
			name: 'Material Symbols',
			description: 'Filled Material Symbols icons by Google',
			icons: materialIcons,
		})
	},
})
