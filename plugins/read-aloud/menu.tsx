import { ActionSheetActionCreators } from '@valenced/discord/actions'
import { Design } from '@valenced/discord/design'
import { getModules } from '@valenced/modules/finders'
import { withName } from '@valenced/modules/finders/filters'
import { instead } from '@valenced/patcher'
import { createElement } from 'react'
import { speak, stopSpeaking } from './speak'
import type { FC, ReactElement, ReactNode } from 'react'

const { ActionSheet, ActionSheetRow } = Design

type LongPressMessageActionSheet = FC<{ message: any; channel: any }>

type Element = ReactElement<{ children?: ReactNode; label?: unknown }>

// message content can be a plain string or Discord's rich text tree
function textOf(node: any): string {
	if (typeof node === 'string') return node
	if (Array.isArray(node)) return node.map(textOf).join('')
	if (node && typeof node === 'object') {
		if (typeof node.content === 'string') return node.content
		return textOf(node.content)
	}
	return ''
}

export function patchMessageActionSheet(
	onError: (e: unknown) => void,
): () => void {
	let unpatch: (() => void) | undefined

	const unsubscribe = getModules(
		// modules/messages/native/long_press/LongPressMessageActionSheet.tsx
		withName<LongPressMessageActionSheet>('LongPressMessageActionSheet'),
		mod => {
			const module = mod as { default: LongPressMessageActionSheet }
			unpatch = instead(module, 'default', (args, Sheet) => {
				const tree = Reflect.apply(Sheet, undefined, args) as Element

				try {
					const [{ message }] = args as [{ message: any }]
					const text = textOf(message?.content)
					if (text)
						addToActionSheet(
							tree,
							createElement(ReadAloudActions, { text }),
							true,
						)
				} catch (e) {
					onError(e)
				}

				return tree
			})
		},
		{ returnNamespace: true },
	)

	return () => {
		unsubscribe()
		unpatch?.()
	}
}

function ReadAloudActions({ text }: { text: string }) {
	const run = (action: () => void) => () => {
		try {
			ActionSheetActionCreators.hideActionSheet()
		} catch {}
		action()
	}

	return (
		<ActionSheetRow.Group>
			<ActionSheetRow
				label="Read aloud"
				onPress={run(() => void speak(text))}
			/>
			<ActionSheetRow label="Stop reading" onPress={run(stopSpeaking)} />
		</ActionSheetRow.Group>
	)
}

// Same shape the message-logger plugin uses: splice a group into the
// rendered ActionSheet's children.
function addToActionSheet(tree: unknown, group: ReactNode, beforeLast = false) {
	const sheet = findActionSheet(tree)
	if (!sheet) return

	const children = [sheet.props.children].flat().filter(Boolean)
	children.splice(
		beforeLast ? Math.max(children.length - 1, 0) : children.length,
		0,
		group,
	)
	sheet.props.children = children
}

function findActionSheet(element: unknown): Element | undefined {
	if (!element || typeof element !== 'object') return
	if (Array.isArray(element)) {
		for (const child of element) {
			const found = findActionSheet(child)
			if (found) return found
		}
		return
	}

	const { type, props } = element as Element
	if (type === ActionSheet) return element as Element
	return findActionSheet(props?.children)
}
