import { onFluxEventDispatched, Stores } from '@valenced/discord/flux'
import { patchMessageActionSheet } from './menu'
import SettingsComponent from './settings'
import { DefaultSettings } from './shared'
import { speak, stopSpeaking } from './speak'
import type { Settings } from './shared'

function store(name: string): any {
	try {
		return (Stores as unknown as Record<string, any>)[name]
	} catch {
		return undefined
	}
}

export default plugin<{ jsonStorage: Settings }>({
	jsonStorage: { load: true, default: DefaultSettings },
	start({ cleanup, jsonStorage, plugin }) {
		cleanup(stopSpeaking)
		cleanup(patchMessageActionSheet(error => plugin.reportError(String(error))))
		cleanup(
			onFluxEventDispatched('MESSAGE_CREATE', (payload: any) => {
				try {
					const message = payload?.message ?? payload
					const content = message?.content
					const author = message?.author
					const selfId = store('UserStore')?.getCurrentUser?.()?.id
					const mode = jsonStorage.cache?.mode ?? 'off'

					const shouldRead =
						mode !== 'off' &&
						typeof content === 'string' &&
						content.trim() &&
						(message?.type == null || message.type === 0) &&
						author?.id &&
						!author.bot &&
						author.id !== selfId &&
						(mode === 'all' ||
							message?.mention_everyone === true ||
							(Array.isArray(message?.mentions) &&
								message.mentions.some((user: any) => user?.id === selfId)))

					if (shouldRead) {
						const name = author.globalName ?? author.username ?? 'Someone'
						void speak(`${name}: ${content}`)
					}
				} catch {}
				// handing the payload back keeps the message visible for everyone else
				return payload
			}),
		)
	},
	SettingsComponent,
})
