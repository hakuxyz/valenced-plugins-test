import { initFontStore, registerStoredFonts } from './store'
import SettingsComponent from './settings'
import { DefaultStorage, type Storage } from './shared'

export default plugin<{ jsonStorage: Storage }>({
	jsonStorage: {
		load: true,
		default: DefaultStorage,
	},
	async start(api) {
		initFontStore(api.jsonStorage, api.plugin.manifest, (api as any).themes)
		await registerStoredFonts()
	},
	SettingsComponent: ({ api }) => <SettingsComponent api={api} />,
})
