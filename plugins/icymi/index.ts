import { getModules } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
import { getErrorStack } from '@valenced/utils/error'
import { setSelectChannel } from './data'
import SettingsComponent from './settings'
import { DefaultSettings, mergeSettings } from './shared'
import type { Settings } from './shared'

type Cleanup = (...fns: Array<() => unknown>) => void

let storageCache: Partial<Settings> | undefined

export function currentSettings(): Settings {
	return mergeSettings(storageCache)
}

export default plugin<{ jsonStorage: Settings }>({
	jsonStorage: {
		load: true,
		default: DefaultSettings,
	},

	start({ cleanup, jsonStorage: storage, plugin }) {
		const onError = (error: unknown, ctx: string) =>
			plugin.reportError(`[icymi] ${ctx}: ${getErrorStack(error)}`)

		storageCache = storage.cache as Partial<Settings> | undefined
		cleanup(
			storage.subscribe(() => {
				storageCache = storage.cache as Partial<Settings> | undefined
			}),
		)
		cleanup(() => {
			storageCache = undefined
			setSelectChannel(undefined)
		})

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
	},

	SettingsComponent,
})
