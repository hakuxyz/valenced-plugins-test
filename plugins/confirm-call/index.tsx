import { AlertActionCreators } from '@valenced/discord/actions'
import { Design } from '@valenced/discord/design'
import { getModules } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
import { instead } from '@valenced/patcher'
import { getErrorStack } from '@valenced/utils/error'
import SettingsComponent from './settings'
import { DefaultSettings, mergeSettings } from './shared'
import type { AnyFunction } from '@valenced/utils/types'
import type { Settings } from './shared'

type Cleanup = (...fns: Array<() => unknown>) => void

type LooseInstead = (
	parent: Record<string, AnyFunction>,
	key: string,
	hook: (args: any[], original: AnyFunction) => any,
) => () => unknown

const insteadLoose = instead as unknown as LooseInstead
const { AlertActionButton, AlertModal } = Design

let storageCache: Partial<Settings> | undefined

function currentSettings(): Settings {
	return mergeSettings(storageCache)
}

function setCache(next?: Partial<Settings> | null) {
	storageCache = next ?? undefined
}

function confirmCall(
	onConfirm: () => void,
	onError: (e: unknown, ctx: string) => void,
) {
	try {
		AlertActionCreators.openAlert(
			'hakuxyz.confirm-call.confirm',
			<AlertModal
				title="Start call?"
				content="You pressed the call button. Do you want to start this call?"
				actions={
					<>
						<AlertActionButton
							variant="primary"
							text="Call"
							onPress={onConfirm}
						/>
						<AlertActionButton variant="secondary" text="Cancel" />
					</>
				}
			/>,
		)
	} catch (e) {
		// if the alert fails, do not start the call by accident
		onError(e, 'show confirm alert')
	}
}

function patchCallMethod(
	parent: any,
	key: string,
	cleanup: Cleanup,
	onError: (e: unknown, ctx: string) => void,
) {
	const original = parent?.[key]
	if (typeof original !== 'function') return false
	if ((original as any).__confirmCallPatched) return false

	cleanup(
		insteadLoose(parent, key, (args, orig) => {
			try {
				const mode = currentSettings().mode
				if (mode === 'off') return orig.apply(parent, args)
				if (mode === 'block') return undefined

				confirmCall(() => {
					try {
						orig.apply(parent, args)
					} catch (e) {
						onError(e, `call original ${key}`)
					}
				}, onError)
				return undefined
			} catch (e) {
				onError(e, `patch ${key}`)
				return orig.apply(parent, args)
			}
		}),
	)
	;(parent[key] as any).__confirmCallPatched = true
	return true
}

export default plugin<{ jsonStorage: Settings }>({
	jsonStorage: {
		load: true,
		default: DefaultSettings,
	},

	start({ cleanup, jsonStorage: storage, plugin }) {
		const onError = (error: unknown, ctx: string) =>
			plugin.reportError(`[confirm-call] ${ctx}: ${getErrorStack(error)}`)

		setCache(storage.cache as Partial<Settings> | undefined)
		cleanup(
			storage.subscribe(() => {
				setCache(storage.cache as Partial<Settings> | undefined)
			}),
		)
		cleanup(() => setCache(undefined))

		let patched = 0

		const tryPatch = (exports: any, label: string) => {
			try {
				for (const key of ['call', 'startCall']) {
					if (typeof exports?.[key] === 'function') {
						if (patchCallMethod(exports, key, cleanup, onError)) patched++
					}
				}
			} catch (e) {
				onError(e, label)
			}
		}

		// common discord call action module (has call + ring)
		cleanup(
			getModules(
				withProps('call', 'ring'),
				(m: any) => tryPatch(m, 'call+ring'),
				{ max: 5 },
			),
		)
		// fallback: module that can start calls from private channels
		cleanup(
			getModules(
				withProps('call', 'selectPrivateChannel'),
				(m: any) => tryPatch(m, 'call+selectPrivateChannel'),
				{ max: 5 },
			),
		)
		// fallback: direct startCall export
		cleanup(
			getModules(withProps('startCall'), (m: any) => tryPatch(m, 'startCall'), {
				max: 5,
			}),
		)

		const timer = setTimeout(() => {
			if (patched === 0) {
				plugin.reportError(
					'[confirm-call] no call module found (expected call/ring or startCall)',
				)
			}
		}, 5000)
		cleanup(() => clearTimeout(timer))
	},

	SettingsComponent,
})
