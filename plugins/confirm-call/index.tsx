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

// matches the call ring endpoint discord uses to start/ring a call
const RING_URL = /\/channels\/([^/?#]+)\/call\/ring(?:[/?#]|$)/

let storageCache: Partial<Settings> | undefined

function currentSettings(): Settings {
	return mergeSettings(storageCache)
}

function setCache(next?: Partial<Settings> | null) {
	storageCache = next ?? undefined
}

function nothingSent() {
	return Promise.resolve({
		ok: true,
		status: 204,
		body: undefined,
		headers: {},
	})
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

interface Http {
	post(request: { url?: unknown }, ...rest: unknown[]): unknown
}

function httpObjectsOf(exports: unknown): Http[] {
	const mod = exports as
		| {
				post?: unknown
				HTTP?: { post?: unknown }
				default?: { post?: unknown; HTTP?: { post?: unknown } }
		  }
		| null
		| undefined
	const candidates = [mod, mod?.HTTP, mod?.default, mod?.default?.HTTP]
	return candidates.filter(
		(candidate): candidate is Http =>
			!!candidate && typeof (candidate as any).post === 'function',
	)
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

		const patched = new WeakSet<object>()
		let patchedCount = 0

		const patchHttp = (exports: unknown) => {
			for (const http of httpObjectsOf(exports)) {
				if (patched.has(http)) continue
				patched.add(http)
				cleanup(
					insteadLoose(
						http as unknown as Record<string, AnyFunction>,
						'post',
						(args, original) => {
							try {
								const url = String((args[0] as any)?.url ?? '')
								if (RING_URL.test(url)) {
									const mode = currentSettings().mode
									if (mode === 'block') return nothingSent()
									if (mode === 'confirm') {
										confirmCall(() => {
											try {
												original.apply(http, args)
											} catch (e) {
												onError(e, 'call original post')
											}
										}, onError)
										return nothingSent()
									}
								}
							} catch (e) {
								onError(e, 'http post hook')
							}
							return original.apply(http, args)
						},
					),
				)
				patchedCount++
			}
		}

		// same HTTP modules Better Calls uses for the ring endpoint
		cleanup(getModules(withProps<any>('HTTPResponseError', 'get'), patchHttp))
		cleanup(
			getModules(withProps<any>('get', 'post', 'del', 'patch'), patchHttp),
		)

		const timer = setTimeout(() => {
			if (patchedCount === 0) {
				plugin.reportError(
					'[confirm-call] no HTTP module found (expected post/get HTTP module)',
				)
			}
		}, 5000)
		cleanup(() => clearTimeout(timer))
	},

	SettingsComponent,
})
