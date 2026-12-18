import { NativeModules } from 'react-native'

/** Modules whose whole method list is interesting for the screen-off search. */
const ModulePattern = /proximity|wake.?lock|keep.?awake|screen|power/i

/** Call related modules, where only matching methods are shown. */
const RelatedModulePattern = /voice|call|audio|media|speaker/i
const MethodPattern = /proximity|wake|screen|speaker|audio.?mode|route|communi/i

function methodsOf(mod: any): string[] {
	const names = new Set<string>(Object.getOwnPropertyNames(mod ?? {}))
	const proto = Object.getPrototypeOf(mod)
	if (proto && proto !== Object.prototype) {
		for (const key of Object.getOwnPropertyNames(proto)) names.add(key)
	}
	return [...names].filter(
		name => name !== 'constructor' && typeof mod?.[name] === 'function',
	)
}

export interface ScanResult {
	/** module name -> interesting method names */
	relevant: Record<string, string[]>
	/** every native module the app exposes */
	all: string[]
}

export function scanNativeModules(): ScanResult {
	const relevant: Record<string, string[]> = {}
	const all = Object.keys(NativeModules ?? {}).sort()

	for (const name of all) {
		const methods = methodsOf((NativeModules as any)[name])
		if (!methods.length) continue

		const interesting = ModulePattern.test(name)
			? methods
			: RelatedModulePattern.test(name)
				? methods.filter(method => MethodPattern.test(method))
				: []
		if (interesting.length) relevant[name] = interesting
	}

	return { relevant, all }
}
