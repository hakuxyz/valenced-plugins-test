import {
	AccessibilityInfo,
	NativeModules,
	TurboModuleRegistry,
} from 'react-native'
import { cleanForSpeech } from './shared'

type Speaker = {
	name: string
	speak(text: string): unknown
	stop?: () => unknown
}

function asSpeaker(name: string, mod: any): Speaker | undefined {
	if (!mod || typeof mod.speak !== 'function') return undefined
	return {
		name,
		speak: text => mod.speak(text),
		stop: () => mod.stop?.(),
	}
}

function speechScore(name: string): number {
	if (/texttospeech/i.test(name)) return 3
	if (/speech|tts/i.test(name)) return 2
	if (/voice|talk|say/i.test(name)) return 1
	return 0
}

/** Native modules with a speak method that were found on the last probe. */
export let lastProbe: string[] = []

// Discord ships no documented speech module, so check every native module
// that looks like it could speak instead of trusting a fixed name list.
export function findSpeaker(): Speaker | undefined {
	lastProbe = []
	const found: Array<[number, Speaker]> = []

	const names = (() => {
		try {
			return Object.keys(NativeModules ?? {})
		} catch {
			return []
		}
	})()
	for (const name of names) {
		let mod: any
		try {
			mod = (NativeModules as any)[name]
		} catch {
			continue
		}
		const speaker = asSpeaker(name, mod)
		if (!speaker) continue
		lastProbe.push(name)
		found.push([speechScore(name), speaker])
	}

	// named lookups still help when the module proxy hides the key
	for (const name of ['TextToSpeech', 'Speech', 'SpeechModule', 'ExpoSpeech']) {
		try {
			const speaker = asSpeaker(name, TurboModuleRegistry.get(name as any))
			if (speaker) found.push([speechScore(name), speaker])
		} catch {}
	}

	found.sort((a, b) => b[0] - a[0])
	return found[0]?.[1]
}

let current: Speaker | undefined

export async function speak(text: string): Promise<string> {
	const clean = cleanForSpeech(text)
	if (!clean) return 'nothing to read'
	const speaker = findSpeaker()
	if (!speaker) {
		// speaks only while a screen reader like TalkBack is on
		try {
			AccessibilityInfo.announceForAccessibility(clean)
			return 'announced to screen reader'
		} catch {}
		return 'no speech module found'
	}
	try {
		await speaker.stop?.()
	} catch {}
	current = speaker
	try {
		await speaker.speak(clean)
		return speaker.name
	} catch {
		return `${speaker.name} failed`
	}
}

export function stopSpeaking(): void {
	try {
		current?.stop?.()
	} catch {}
}
