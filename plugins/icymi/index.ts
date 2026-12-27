import {
	onSettingsModulesLoaded,
	refreshSettings,
	registerSettingsItems,
} from '@valenced/discord/modules/settings'
import { getModules } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
import { getErrorStack } from '@valenced/utils/error'
import { setSelectChannel } from './data'
import FeedScreen from './feed'
import SettingsComponent from './settings'
import { DefaultSettings, setSettingsCache } from './shared'
import { IcymiRoute, patchYouBar } from './youbar'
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
		cleanup(
			storage.subscribe(() => setSettingsCache(storage.cache)),
			() => setSettingsCache(undefined),
			() => setSelectChannel(undefined),
		)

		// best-effort navigation hook
		cleanup(
			getModules(
				withProps('selectChannel'),
				(m: any) => {
					try {
						if (typeof m?.selectChannel === 'function')
							setSelectChannel(m.selectChannel.bind(m))
					} catch (e) {
						onError(e, 'selectChannel module')
					}
				},
				{ max: 5 },
			),
		)

		patchYouBar(cleanup, message => plugin.reportError(`[icymi] ${message}`))

		// feed screen, opened by the you bar bolt
		cleanup(
			onSettingsModulesLoaded(() => {
				cleanup(
					registerSettingsItems({
						icymiFeed: {
							parent: null,
							type: 'route',
							useTitle: () => 'ICYMI',
							unsearchable: true,
							screen: {
								route: IcymiRoute,
								getComponent: () => FeedScreen,
							},
						},
					}),
					refreshSettings,
				)
				refreshSettings()
			}),
		)
	},

	SettingsComponent,
})
