import { canActuallyUse, ProductCatalog } from '..'
import type { FakeNitroPluginContext } from '..'

export default function themes({
	cleanup,
	jsonStorage: storage,
	unscoped: {
		discord: {
			common: {
				flux: { Dispatcher },
			},
			flux: { onFluxEventDispatched },
		},
		modules: {
			finders: {
				getModules,
				filters: { withProps },
			},
		},
		patcher: { before },
	},
}: FakeNitroPluginContext) {
	cleanup(
		getModules(
			withProps<{
				updateMobilePendingThemeIndex(index: number): void
				updateBackgroundGradientPreset(preset: number): void
			}>('updateBackgroundGradientPreset'),
			ClientThemesBackgroundActionCreators => {
				cleanup(
					before(
						ClientThemesBackgroundActionCreators,
						'updateMobilePendingThemeIndex',
						args => {
							if (isNonGradientThemeIndex(args[0]))
								storage.set({ themes: { preset: false } })

							return args
						},
					),
					before(
						ClientThemesBackgroundActionCreators,
						'updateBackgroundGradientPreset',
						args => {
							storage.set({ themes: { preset: args[0] } })
							return args
						},
					),
				)
			},
		),
		onFluxEventDispatched<{
			bypass?: true
			changes: {
				appearance?: {
					shouldSync?: boolean
					settings: {
						theme?: string
						clientThemeSettings?: {
							backgroundGradientPresetId?: number
						}
					}
				}
			}
		}>('SELECTIVELY_SYNCED_USER_SETTINGS_UPDATE', e => {
			const {
				changes: { appearance },
			} = e

			if (
				!canActuallyUse(ProductCatalog.CLIENT_THEMES) &&
				appearance?.shouldSync !== false &&
				appearance?.settings.clientThemeSettings?.backgroundGradientPresetId !==
					undefined
			) {
				const originalPresetId =
					appearance.settings.clientThemeSettings.backgroundGradientPresetId

				setTimeout(() => {
					Dispatcher.dispatch({
						type: 'UPDATE_BACKGROUND_GRADIENT_PRESET',
						presetId: originalPresetId,
					})
				})

				appearance.shouldSync = false
				appearance.settings.clientThemeSettings.backgroundGradientPresetId =
					undefined
			}

			return e
		}),
	)
}

function isNonGradientThemeIndex(index: number) {
	return index < 4
}
