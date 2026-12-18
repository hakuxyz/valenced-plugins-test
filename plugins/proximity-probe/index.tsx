import { instead } from '@valenced/patcher'
import { noop } from '@valenced/utils/callback'
import { NativeModules } from 'react-native'
import { scanNativeModules } from './scan'
import SettingsComponent from './settings'
import { DefaultSettings } from './shared'
import type { Settings } from './shared'

type AnyFunction = (...args: any[]) => any
type Cleanup = (...fns: Array<() => unknown>) => void
type LooseInstead = (
	parent: Record<string, AnyFunction>,
	key: string,
	hook: (args: any[], original: AnyFunction) => any,
) => () => void

const insteadLoose = instead as unknown as LooseInstead

/** Methods that look like they turn the proximity screen-off on. */
const PatchPattern = /proximity/i

function install(cleanup: Cleanup): void {
	const { relevant } = scanNativeModules()
	for (const [moduleName, methods] of Object.entries(relevant)) {
		const mod = (NativeModules as any)[moduleName]
		for (const method of methods) {
			if (!PatchPattern.test(method) && !PatchPattern.test(moduleName)) continue
			try {
				cleanup(insteadLoose(mod, method, (_args, _original) => noop()))
			} catch {}
		}
	}
}

export default plugin<{ jsonStorage: Settings }>({
	jsonStorage: {
		load: true,
		default: DefaultSettings,
	},
	start({ cleanup, jsonStorage: storage }) {
		if (storage.cache?.enabled) install(cleanup)
	},
	SettingsComponent,
})
