import { getNativeModule } from '@valenced/modules/native'
import { NativeModules, TurboModuleRegistry } from 'react-native'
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

// Discord may or may not ship a speech module, so try the known names.
export function findSpeaker(): Speaker | undefined {
	const loads: Array<[string, () => any]> = [
		['TextToSpeech', () => NativeModules.TextToSpeech],
		['TextToSpeech', () => TurboModuleRegistry.get('TextToSpeech')],
		['TextToSpeech', () => getNativeModule('TextToSpeech')],
		['ExpoSpeech', () => NativeModules.ExpoSpeech],
		['ExpoSpeech', () => TurboModuleRegistry.get('ExpoSpeech')],
	]
	for (const [name, load] of loads) {
		try {
			const speaker = asSpeaker(name, load())
			if (speaker) return speaker
		} catch {}
	}
	return undefined
}

let current: Speaker | undefined

export async function speak(text: string): Promise<string> {
	const clean = cleanForSpeech(text)
	if (!clean) return 'nothing to read'
	const speaker = findSpeaker()
	if (!speaker) return 'no speech module found'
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
