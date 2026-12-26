import { getModules } from '@valenced/modules/finders'
import { withName, withProps } from '@valenced/modules/finders/filters'
import { after, before, instead } from '@valenced/patcher'
import { getErrorStack } from '@valenced/utils/error'
import React, { createElement, useEffect, useRef, useState } from 'react'
import { Image, PanResponder, View } from 'react-native'
import SettingsComponent from './settings'
import { DefaultSettings, mergeSettings, ZOOM_LEVELS } from './shared'
import type { AnyFunction } from '@valenced/utils/types'
import type { Settings, ZoomLevel } from './shared'

type Cleanup = (...fns: Array<() => unknown>) => void

type LooseBefore = (
	parent: Record<string, AnyFunction>,
	key: string,
	hook: (args: any[]) => any,
) => () => void

type LooseAfter = (
	parent: Record<string, AnyFunction>,
	key: string,
	hook: (result: any) => any,
) => () => void

type LooseInstead = (
	parent: Record<string, AnyFunction>,
	key: string,
	hook: (args: any[], original: AnyFunction) => any,
) => () => unknown

const beforeLoose = before as unknown as LooseBefore
const afterLoose = after as unknown as LooseAfter
const insteadLoose = instead as unknown as LooseInstead

let storageCache: Partial<Settings> | undefined
let lastImageUri: string | undefined

function currentSettings(): Settings {
	return mergeSettings(storageCache)
}

function setCache(next?: Partial<Settings> | null) {
	storageCache = next ?? undefined
}

function pickUri(source: any): string | undefined {
	if (!source || typeof source !== 'object') return undefined
	for (const key of ['uri', 'sourceURI', 'url', 'proxy_url', 'proxyURL']) {
		const value = source[key]
		if (typeof value === 'string' && value) return value
	}
	return undefined
}

function uriFromOpenArgs(args: any[]): string | undefined {
	const props = args?.[0]
	if (!props || typeof props !== 'object') return undefined
	const sources = Array.isArray(props.initialSources)
		? props.initialSources
		: []
	const index = typeof props.initialIndex === 'number' ? props.initialIndex : 0
	const source = sources[index] ?? sources[0]
	return pickUri(source)
}

// clamp a value between min and max
function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value))
}

function nextZoom(current: ZoomLevel, delta: number): ZoomLevel {
	const idx = ZOOM_LEVELS.indexOf(current)
	if (idx < 0) return current
	const next = clamp(idx + (delta > 0 ? 1 : -1), 0, ZOOM_LEVELS.length - 1)
	return ZOOM_LEVELS[next] ?? current
}

type Point = { x: number; y: number }

function ZoomLensOverlay(props: { children: any; uri?: string }) {
	const settings = currentSettings()
	const [active, setActive] = useState(false)
	const [point, setPoint] = useState<Point>({ x: 0, y: 0 })
	const [layout, setLayout] = useState({ width: 0, height: 0 })
	const [zoom, setZoom] = useState<ZoomLevel>(settings.zoom)
	const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
	const activeRef = useRef(false)
	const pointRef = useRef<Point>({ x: 0, y: 0 })
	const layoutRef = useRef({ width: 0, height: 0 })
	const zoomRef = useRef<ZoomLevel>(settings.zoom)

	useEffect(() => {
		zoomRef.current = settings.zoom
		if (!activeRef.current) setZoom(settings.zoom)
	}, [settings.zoom])

	useEffect(() => {
		return () => {
			if (holdTimer.current) clearTimeout(holdTimer.current)
		}
	}, [])

	const clearHold = () => {
		if (holdTimer.current) {
			clearTimeout(holdTimer.current)
			holdTimer.current = null
		}
	}

	const activate = (p: Point) => {
		activeRef.current = true
		pointRef.current = p
		setPoint(p)
		setZoom(zoomRef.current)
		setActive(true)
	}

	const deactivate = () => {
		clearHold()
		activeRef.current = false
		setActive(false)
	}

	const updatePoint = (p: Point) => {
		pointRef.current = p
		setPoint(p)
	}

	const panResponder = useRef(
		PanResponder.create({
			onStartShouldSetPanResponder: () => false,
			onMoveShouldSetPanResponder: (_evt, gesture) => {
				// only capture once loupe is active so normal swipes still work
				if (!activeRef.current) return false
				return Math.abs(gesture.dx) > 1 || Math.abs(gesture.dy) > 1
			},
			onMoveShouldSetPanResponderCapture: () => activeRef.current,
			onPanResponderMove: (evt, gesture) => {
				if (!activeRef.current) return
				const lx = layoutRef.current.width
				const ly = layoutRef.current.height
				// use moveX/moveY when available, fall back to gesture delta
				const touch = evt.nativeEvent as any
				const x =
					typeof touch.pageX === 'number'
						? touch.pageX
						: pointRef.current.x + gesture.dx
				const y =
					typeof touch.pageY === 'number'
						? touch.pageY
						: pointRef.current.y + gesture.dy
				updatePoint({ x: clamp(x, 0, lx || x), y: clamp(y, 0, ly || y) })
			},
			onPanResponderTerminationRequest: () => !activeRef.current,
			onPanResponderRelease: deactivate,
			onPanResponderTerminate: deactivate,
		}),
	).current

	const uri = props.uri ?? lastImageUri
	const lensSize = settings.lensSize
	const radius = lensSize / 2
	const z = active ? zoom : settings.zoom

	// place loupe above finger so it is visible
	const lensLeft = clamp(
		point.x - radius,
		0,
		Math.max(0, layout.width - lensSize),
	)
	const lensTop = clamp(
		point.y - lensSize - 24,
		0,
		Math.max(0, layout.height - lensSize),
	)

	const imageW = layout.width * z
	const imageH = layout.height * z
	const focusX = clamp(point.x, 0, layout.width)
	const focusY = clamp(point.y, 0, layout.height)
	const imageLeft = -(focusX * z - radius)
	const imageTop = -(focusY * z - radius)

	const pointFromEvent = (evt: any, fallback: Point): Point => {
		const touch = evt?.nativeEvent ?? {}
		// locationX/Y are local to the view; pageX/Y are screen coords
		const x =
			typeof touch.locationX === 'number'
				? touch.locationX
				: typeof touch.pageX === 'number'
					? touch.pageX
					: fallback.x
		const y =
			typeof touch.locationY === 'number'
				? touch.locationY
				: typeof touch.pageY === 'number'
					? touch.pageY
					: fallback.y
		return { x, y }
	}

	const onTouchStart = (evt: any) => {
		if (!currentSettings().enabled) return
		const p = pointFromEvent(evt, { x: 0, y: 0 })
		pointRef.current = p
		setPoint(p)
		clearHold()
		holdTimer.current = setTimeout(() => {
			holdTimer.current = null
			activate(pointRef.current)
		}, 180)
	}

	const onTouchMove = (evt: any) => {
		const p = pointFromEvent(evt, pointRef.current)
		if (activeRef.current) {
			updatePoint(p)
			return
		}
		// small movement before activation cancels hold so swipe/drag still works
		const dx = p.x - pointRef.current.x
		const dy = p.y - pointRef.current.y
		if (dx * dx + dy * dy > 64) clearHold()
	}

	const onTouchEnd = () => {
		deactivate()
	}

	const onWheel = (evt: any) => {
		if (!activeRef.current) return
		const delta = typeof evt?.deltaY === 'number' ? evt.deltaY : 0
		if (!delta) return
		const next = nextZoom(zoomRef.current, delta < 0 ? 1 : -1)
		zoomRef.current = next
		setZoom(next)
		// stop viewer/page from scrolling while adjusting the loupe
		if (typeof evt?.preventDefault === 'function') evt.preventDefault()
		if (typeof evt?.stopPropagation === 'function') evt.stopPropagation()
	}

	return (
		<View
			style={{ flex: 1 }}
			onLayout={e => {
				const { width, height } = e.nativeEvent.layout
				const next = { width, height }
				layoutRef.current = next
				setLayout(next)
			}}
			onTouchStart={onTouchStart}
			onTouchMove={onTouchMove}
			onTouchEnd={onTouchEnd}
			onTouchCancel={onTouchEnd}
			// @ts-expect-error wheel exists on desktop/web targets
			onWheel={onWheel}
			{...panResponder.panHandlers}
		>
			{props.children}

			{active && uri && layout.width > 0 && layout.height > 0 ? (
				<View
					pointerEvents="none"
					style={{
						position: 'absolute',
						left: lensLeft,
						top: lensTop,
						width: lensSize,
						height: lensSize,
						borderRadius: radius,
						overflow: 'hidden',
						borderWidth: 2,
						borderColor: 'rgba(255,255,255,0.9)',
						backgroundColor: '#000',
					}}
				>
					<Image
						source={{ uri }}
						resizeMode="stretch"
						style={{
							position: 'absolute',
							left: imageLeft,
							top: imageTop,
							width: imageW,
							height: imageH,
						}}
					/>
				</View>
			) : null}

			{active ? (
				// blocks swipe-to-close while the lens is active
				<View
					pointerEvents="auto"
					style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
					onTouchMove={onTouchMove}
					onTouchEnd={onTouchEnd}
					onTouchCancel={onTouchEnd}
					// @ts-expect-error wheel exists on desktop/web targets
					onWheel={onWheel}
				/>
			) : null}
		</View>
	)
}

function wrapMediaModalComponent(
	component: any,
	onError: (e: unknown, ctx: string) => void,
): any {
	if (!component) return component
	if (component.__vzLensWrapped) return component

	const wrapped = (props: any) => {
		try {
			const settings = currentSettings()
			const uri =
				pickUri(props?.source) ??
				pickUri(props?.item) ??
				pickUri(props?.image) ??
				(Array.isArray(props?.initialSources)
					? pickUri(
							props.initialSources[props.initialIndex ?? 0] ??
								props.initialSources[0],
						)
					: undefined) ??
				lastImageUri

			const element = typeof component === 'function' ? component(props) : null

			if (!settings.enabled || !element)
				return element ?? createElement(component, props)

			return createElement(ZoomLensOverlay, { uri, children: element })
		} catch (e) {
			onError(e, 'render wrap')
			try {
				return createElement(component, props)
			} catch {
				return null
			}
		}
	}

	;(wrapped as any).__vzLensWrapped = true
	;(wrapped as any).displayName =
		`ImageZoomLens(${component.displayName ?? component.name ?? 'MediaModal'})`
	// keep static fields used by navigation/modals
	for (const key of Object.keys(component)) {
		try {
			;(wrapped as any)[key] = component[key]
		} catch {}
	}
	return wrapped
}

let loggedOpenProps = false

function wrapOpenMediaModal(
	mod: any,
	key: string,
	onError: (e: unknown, ctx: string) => void,
	cleanup: Cleanup,
) {
	const original = mod?.[key]
	if (typeof original !== 'function') return false

	cleanup(
		beforeLoose(mod, key, (args: any[]) => {
			try {
				const props = args?.[0]
				const uri = uriFromOpenArgs(args)
				if (uri) lastImageUri = uri
				// one-time debug to see what the viewer props look like on this build
				if (!loggedOpenProps && props && typeof props === 'object') {
					loggedOpenProps = true
					const keys = Object.keys(props).slice(0, 20).join(',')
					onError(new Error(`openMediaModal props: ${keys}`), 'debug')
				}
				// wrap known render props so the loupe mounts inside the modal
				if (props && typeof props === 'object' && currentSettings().enabled) {
					for (const renderKey of ['renderItem', 'renderPage', 'children']) {
						const val = (props as any)[renderKey]
						if (typeof val === 'function' && !(val as any).__vzLensWrapped) {
							const orig = val
							const wrapped = (...rargs: any[]) => {
								const out = orig(...rargs)
								if (!out || typeof out !== 'object') return out
								const itemUri =
									pickUri(rargs?.[0]?.item) ?? pickUri(rargs?.[0]) ?? lastImageUri
								return createElement(ZoomLensOverlay, { uri: itemUri, children: out })
							}
							;(wrapped as any).__vzLensWrapped = true
							;(props as any)[renderKey] = wrapped
						}
					}
				}
			} catch (e) {
				onError(e, 'openMediaModal before')
			}
			return args
		}),
	)
	return true
}

export default plugin<{ jsonStorage: Settings }>({
	jsonStorage: {
		load: true,
		default: DefaultSettings,
	},

	start({ cleanup, jsonStorage: storage, plugin }) {
		const onError = (error: unknown, ctx: string) =>
			plugin.reportError(`[image-zoom-lens] ${ctx}: ${getErrorStack(error)}`)

		setCache(storage.cache as Partial<Settings> | undefined)
		cleanup(
			storage.subscribe(() => {
				setCache(storage.cache as Partial<Settings> | undefined)
			}),
		)

		cleanup(() => {
			lastImageUri = undefined
			setCache(undefined)
		})

		let foundOpen = false
		let foundModal = false

		// capture image source when the viewer opens (confirmed module shape)
		cleanup(
			getModules(
				withProps('openMediaModal'),
				(exports: any) => {
					try {
						if (typeof exports?.openMediaModal === 'function') {
							foundOpen = wrapOpenMediaModal(exports, 'openMediaModal', onError, cleanup) || foundOpen
						}
						if (typeof exports?.default?.openMediaModal === 'function') {
							foundOpen =
								wrapOpenMediaModal(exports.default, 'openMediaModal', onError, cleanup) || foundOpen
						}
						// one-time debug: list export names to identify the modal component
						if (!(globalThis as any).__vzLensLoggedExports) {
							(globalThis as any).__vzLensLoggedExports = true
							try {
								const names = [exports, exports?.default]
									.filter((v) => v && typeof v === 'object')
									.flatMap((v) => Object.keys(v as object))
									.filter((k) => /media|modal|image|viewer|zoom|carousel|open/i.test(k))
									.slice(0, 30)
								onError(new Error(`module exports: ${names.join(',') || '(none)'}`), 'debug')
							} catch {}
						}
						// wrap sibling component exports that may be the modal itself
						for (const parent of [exports, exports?.default]) {
							if (!parent || typeof parent !== 'object') continue
							for (const key of Object.keys(parent)) {
								const val = (parent as any)[key]
								if (typeof val !== 'function' || (val as any).__vzLensWrapped) continue
								const name = String((val as any).name || (val as any).displayName || key)
								if (!/media|image|viewer|zoom|carousel/i.test(name)) continue
								if (/open|close|hide|dismiss/i.test(name)) continue
								try {
									if (val.prototype?.render) {
										const proto = val.prototype
										const originalRender = proto.render
										if (typeof originalRender === 'function' && !(originalRender as any).__vzLensWrapped) {
											cleanup(afterLoose(proto, 'render', (result: any) => {
												try {
													if (!currentSettings().enabled) return result
													if (!result || typeof result !== 'object') return result
													return createElement(ZoomLensOverlay, { uri: lastImageUri, children: result })
												} catch (e) { onError(e, name + ' render after'); return result }
											}))
											;(originalRender as any).__vzLensWrapped = true
											foundModal = true
										}
										continue
									}
									const wrapped = wrapMediaModalComponent(val, onError)
									if (wrapped && wrapped !== val) {
										;(parent as any)[key] = wrapped
										foundModal = true
										cleanup(() => { try { if ((parent as any)[key] === wrapped) (parent as any)[key] = val } catch (e) { onError(e, 'restore ' + name) } })
									}
								} catch {}
							}
						}
					} catch (e) {
						onError(e, 'patch openMediaModal module')
					}
				},
				{ max: 10 },
			),
		)

		// wrap the media modal component to mount the loupe overlay
		cleanup(
			getModules(
				withName('MediaModal'),
				(exports: any) => {
					try {
						const candidates: Array<[any, string]> = [
							[exports, 'default'],
							[exports, 'MediaModal'],
							[exports?.default, 'default'],
						]
						for (const [parent, key] of candidates) {
							const comp = parent?.[key]
							if (typeof comp !== 'function' || (comp as any).__vzLensWrapped) continue
							// class component: patch render method
							if (comp.prototype?.render) {
								const proto = comp.prototype
								const originalRender = proto.render
								if (typeof originalRender === 'function' && !(originalRender as any).__vzLensWrapped) {
									cleanup(afterLoose(proto, 'render', (result: any) => {
										try {
											if (!currentSettings().enabled) return result
											if (!result || typeof result !== 'object') return result
											return createElement(ZoomLensOverlay, { uri: lastImageUri, children: result })
										} catch (e) {
											onError(e, 'MediaModal render after')
											return result
										}
									}))
									;(originalRender as any).__vzLensWrapped = true
									foundModal = true
								}
								continue
							}
							const wrapped = wrapMediaModalComponent(comp, onError)
							if (wrapped && wrapped !== comp) {
								parent[key] = wrapped
								foundModal = true
								cleanup(() => {
									try {
										if (parent[key] === wrapped) parent[key] = comp
									} catch (e) {
										onError(e, 'restore MediaModal')
									}
								})
							}
						}
					} catch (e) {
						onError(e, 'patch MediaModal')
					}
				},
				{ max: 5 },
			),
		)

		// extra name probes for builds where the modal is not named MediaModal
		for (const name of ['MediaViewer', 'ImageModal', 'ZoomableMediaModal']) {
			cleanup(
				getModules(
					withName(name),
					(exports: any) => {
						try {
							const candidates: Array<[any, string]> = [
								[exports, 'default'],
								[exports, name],
								[exports?.default, 'default'],
							]
							for (const [parent, key] of candidates) {
								const comp = parent?.[key]
								if (typeof comp !== 'function' || (comp as any).__vzLensWrapped) continue
								if (comp.prototype?.render) {
									const proto = comp.prototype
									const originalRender = proto.render
									if (typeof originalRender === 'function' && !(originalRender as any).__vzLensWrapped) {
										cleanup(afterLoose(proto, 'render', (result: any) => {
											try {
												if (!currentSettings().enabled) return result
												if (!result || typeof result !== 'object') return result
												return createElement(ZoomLensOverlay, { uri: lastImageUri, children: result })
											} catch (e) {
												onError(e, `${name} render after`)
												return result
											}
										}))
										;(originalRender as any).__vzLensWrapped = true
										foundModal = true
									}
									continue
								}
								const wrapped = wrapMediaModalComponent(comp, onError)
								if (wrapped && wrapped !== comp) {
									parent[key] = wrapped
									foundModal = true
									cleanup(() => {
										try {
											if (parent[key] === wrapped) parent[key] = comp
										} catch (e) {
											onError(e, `restore ${name}`)
										}
									})
								}
							}
						} catch (e) {
							onError(e, `patch ${name}`)
						}
					},
					{ max: 5 },
				),
			)
		}

		// fallback: some builds expose the modal under a different export name
		cleanup(
			getModules(
				withProps('renderMediaModal'),
				(exports: any) => {
					try {
						if (typeof exports.renderMediaModal !== 'function') return
						const original = exports.renderMediaModal
						if ((original as any).__vzLensWrapped) return
						cleanup(
							afterLoose(exports, 'renderMediaModal', (result: any) => {
								try {
									if (!currentSettings().enabled) return result
									if (!result || typeof result !== 'object') return result
									return createElement(ZoomLensOverlay, {
										uri: lastImageUri,
										children: result,
									})
								} catch (e) {
									onError(e, 'renderMediaModal after')
									return result
								}
							}),
						)
						foundModal = true
					} catch (e) {
						onError(e, 'patch renderMediaModal')
					}
				},
				{ max: 5 },
			),
		)

		// targeted fallback: wrap React elements that look like the media modal
		const wrapCreate = (mod: any, key: string) => {
			try {
				if (typeof mod?.[key] !== 'function') return
				if ((mod[key] as any).__vzLensWrapped) return
				const original = mod[key].bind(mod)
				const wrapped = (type: any, props: any, ...rest: any[]) => {
					const el = original(type, props, ...rest)
					try {
						if (!currentSettings().enabled) return el
						if (!props || typeof props !== 'object') return el
						const hasSources = Array.isArray((props as any).initialSources)
						if (!hasSources) return el
						if ((props as any).__vzLensWrapped) return el
						const uri = pickUri((props as any).initialSources?.[(props as any).initialIndex ?? 0] ?? (props as any).initialSources?.[0]) ?? lastImageUri
						if (!(globalThis as any).__vzLensLoggedHook) {
							;(globalThis as any).__vzLensLoggedHook = true
							onError(new Error(`createElement hook hit: ${String((type as any)?.name || (type as any)?.displayName || typeof type)}`), 'debug')
						}
						foundModal = true
						return createElement(ZoomLensOverlay, { uri, children: el })
					} catch {
						return el
					}
				}
				;(wrapped as any).__vzLensWrapped = true
				mod[key] = wrapped
				cleanup(() => { try { if (mod[key] === wrapped) mod[key] = original } catch {} })
			} catch (e) {
				onError(e, `patch React.${key}`)
			}
		}

		cleanup(
			getModules(
				withProps('createElement', 'cloneElement'),
				(ReactMod: any) => {
					wrapCreate(ReactMod, 'createElement')
				},
				{ max: 2 },
			),
		)
		cleanup(
			getModules(
				withProps('jsx', 'jsxs'),
				(JsxMod: any) => {
					wrapCreate(JsxMod, 'jsx')
					wrapCreate(JsxMod, 'jsxs')
				},
				{ max: 2 },
			),
		)

		// quiet status timer (no noisy warning when openMediaModal was found)
		const statusTimer = setTimeout(() => {
			if (!foundOpen && !foundModal) {
				plugin.reportError(
					'[image-zoom-lens] media viewer module not found (expected openMediaModal/MediaModal)',
				)
			}
		}, 12000)
		cleanup(() => clearTimeout(statusTimer))
	},

	SettingsComponent,
})
