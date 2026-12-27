import {
	onSettingsModulesLoaded,
	refreshSettings,
	registerSettingsItems,
} from '@valenced/discord/modules/settings'
import { getErrorStack } from '@valenced/utils/error'
import FeedScreen from './feed'
import { FeedRoute, ServerRoute, ServersRoute } from './routes'
import ServerScreen from './server'
import ServersScreen from './servers'
import SettingsComponent from './settings'
import { DefaultSettings, setSettingsCache, setSettingsWriter } from './shared'
import { patchYouBar } from './youbar'
import type { Settings } from './shared'

export default plugin<{ jsonStorage: Settings }>({
	jsonStorage: {
		load: true,
		default: DefaultSettings,
	},

	start({ cleanup, jsonStorage: storage, plugin }) {
		const onError = (error: unknown, ctx: string) =>
			plugin.reportError(`[icymi] ${ctx}: ${getErrorStack(error)}`)

		setSettingsCache(storage.cache)
		// sheets and route screens write through here, storage stays in one place
		setSettingsWriter(patch => storage.set(patch))
		cleanup(
			storage.subscribe(() => setSettingsCache(storage.cache)),
			() => setSettingsCache(undefined),
			() => setSettingsWriter(undefined),
		)

		// optional hooks must not take the whole plugin down with them
		try {
			patchYouBar(cleanup, message => plugin.reportError(`[icymi] ${message}`))
		} catch (e) {
			onError(e, 'you bar shortcut')
		}

		// feed, filters and per server preferences, opened by the you bar bolt
		cleanup(
			onSettingsModulesLoaded(() => {
				try {
					cleanup(
						registerSettingsItems({
							icymiFeed: {
								parent: null,
								type: 'route',
								useTitle: () => 'ICYMI',
								unsearchable: true,
								screen: {
									route: FeedRoute,
									getComponent: () => FeedScreen,
								},
							},
							icymiServers: {
								parent: null,
								type: 'route',
								useTitle: () => 'Filters',
								unsearchable: true,
								screen: {
									route: ServersRoute,
									getComponent: () => ServersScreen,
								},
							},
							icymiServer: {
								parent: null,
								type: 'route',
								useTitle: () => 'Server Preferences',
								unsearchable: true,
								screen: {
									route: ServerRoute,
									getComponent: () => ServerScreen,
								},
							},
						}),
						refreshSettings,
					)
					refreshSettings()
				} catch (e) {
					onError(e, 'feed screen registration')
				}
			}),
		)
	},

	SettingsComponent,
})
