import { materialIcons } from './icons'
import { outlineIcons } from './outline'
import { patchShapes } from './shapes'
import { materialYouDark, materialYouLight } from './theme'

interface ThemesApi {
	registerGroup(id: string, group: { name: string; description?: string }): void
	registerTheme(
		groupId: string,
		themeId: string,
		theme: {
			name: string
			description?: string
			getColors: () => {
				semantic?: Record<string, Record<string, string>>
				raw?: Record<string, string>
			}
		},
	): void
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
			description:
				'Material You colors, Material Symbols icons and expressive shapes',
		})
		themes.registerTheme('material3', 'material-you', {
			name: 'Material You',
			description: 'Official M3 color roles for every base theme',
			getColors: () => ({
				semantic: {
					dark: materialYouDark,
					darker: materialYouDark,
					midnight: materialYouDark,
					light: materialYouLight,
				},
			}),
		})
		themes.registerIconPack('material3', 'filled', {
			name: 'Material Symbols',
			description: 'Filled Material Symbols icons by Google',
			icons: materialIcons,
		})
		themes.registerIconPack('material3', 'outline', {
			name: 'Material Symbols Outline',
			description: 'Outlined Material Symbols icons by Google',
			icons: outlineIcons,
		})
	},

	init({ cleanup }: { cleanup: (...fns: Array<() => unknown>) => void }) {
		patchShapes(cleanup)
	},
})
