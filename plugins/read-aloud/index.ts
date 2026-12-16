import { onFluxEventDispatched, Stores } from '@valenced/discord/flux'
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
	start({ cleanup, jsonStorage }) {
		cleanup(stopSpeaking)
		cleanup(
			onFluxEventDispatched('MESSAGE_CREATE', (payload: any) => {
				try {
					const mode = jsonStorage.cache?.mode ?? 'off'
					if (mode === 'off') return

					const message = payload?.message ?? payload
					const content = message?.content
					if (typeof content !== 'string' || !content.trim()) return
					if (message?.type != null && message.type !== 0) return

					const author = message?.author
					if (!author?.id || author.bot) return

					const selfId = store('UserStore')?.getCurrentUser?.()?.id
					if (author.id === selfId) return

					if (mode === 'mentions') {
						const mentioned =
							message?.mention_everyone === true ||
							(Array.isArray(message?.mentions) &&
								message.mentions.some((user: any) => user?.id === selfId))
						if (!mentioned) return
					}

					const name = author.globalName ?? author.username ?? 'Someone'
					void speak(`${name}: ${content}`)
				} catch {}
			}),
		)
	},
	SettingsComponent,
})
