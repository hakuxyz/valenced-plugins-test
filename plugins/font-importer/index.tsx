import SettingsComponent from './settings'
import { DefaultStorage } from './shared'
import { initFontStore, registerStoredFonts } from './store'
import type { Storage } from './shared'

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
