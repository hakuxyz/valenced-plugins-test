import { Tokens } from '@valenced/discord/common/tokens'
import { Stores } from '@valenced/discord/flux'
import { Image, Linking, StyleSheet, Text } from 'react-native'
import type { ReactNode } from 'react'

// order matters: fenced code and **bold** have to win over *italic*
const PATTERN_SOURCE =
	'```([\\s\\S]*?)```|`([^`\\n]+)`|\\*\\*([^*\\n]+)\\*\\*|__([^_\\n]+)__|~~([^~\\n]+)~~|\\*([^*\\n]+)\\*|<@!?(\\d+)>|<#(\\d+)>|<@&(\\d+)>|<t:(\\d+)(?::(\\w+))?>|<(a)?:[^:>]+:(\\d+)>|(https?:\\/\\/[^\\s<]+)'

const styles = StyleSheet.create({
	bold: { fontWeight: '700' },
	italic: { fontStyle: 'italic' },
	underline: { textDecorationLine: 'underline' },
	strike: { textDecorationLine: 'line-through' },
	code: {
		fontFamily: 'monospace',
		backgroundColor: 'rgba(128,128,128,0.28)',
		borderRadius: 4,
	},
	block: {
		fontFamily: 'monospace',
		backgroundColor: 'rgba(128,128,128,0.18)',
		borderRadius: 8,
		padding: 6,
	},
	emoji: { width: 18, height: 18 },
})

function anyStore(name: string): any {
	try {
		return (Stores as unknown as Record<string, any>)[name]
	} catch {
		return undefined
	}
}

function userName(id: string): string {
	try {
		const user = anyStore('UserStore')?.getUser?.(id)
		const name = user?.globalName ?? user?.username
		if (name) return `@${name}`
	} catch {
		// user not in cache, the id is still honest
	}
	return '@someone'
}

function channelName(id: string): string {
	try {
		const name = anyStore('ChannelStore')?.getChannel?.(id)?.name
		if (name) return `#${name}`
	} catch {
		// channel not in cache
	}
	return '#channel'
}

function formatStamp(seconds: string, relative?: string): string {
	const date = new Date(Number(seconds) * 1000)
	if (relative === 'R') {
		const diff = date.getTime() - Date.now()
		const abs = Math.abs(diff)
		const text =
			abs < 60_000
				? `${Math.round(abs / 1000)} seconds`
				: abs < 3_600_000
					? `${Math.round(abs / 60_000)} minutes`
					: abs < 86_400_000
						? `${Math.round(abs / 3_600_000)} hours`
						: `${Math.round(abs / 86_400_000)} days`
		return diff < 0 ? `${text} ago` : `in ${text}`
	}
	return date.toLocaleString(undefined, {
		month: 'short',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	})
}

export function emojiUrl(
	animated: string | boolean | undefined,
	id: string,
): string {
	return `https://cdn.discordapp.com/emojis/${id}.${animated ? 'gif' : 'png'}?size=48`
}

function token(match: RegExpExecArray, key: number): ReactNode {
	// tokens are read here, never at module load
	const colors = Tokens.default.colors
	const brand = { color: colors.TEXT_BRAND }
	if (match[1] !== undefined)
		return (
			<Text key={key} style={styles.block}>
				{`\n${match[1]}\n`}
			</Text>
		)
	if (match[2] !== undefined)
		return (
			<Text key={key} style={styles.code}>
				{match[2]}
			</Text>
		)
	if (match[3] !== undefined)
		return (
			<Text key={key} style={styles.bold}>
				{renderMarkdown(match[3])}
			</Text>
		)
	if (match[4] !== undefined)
		return (
			<Text key={key} style={styles.underline}>
				{renderMarkdown(match[4])}
			</Text>
		)
	if (match[5] !== undefined)
		return (
			<Text key={key} style={styles.strike}>
				{renderMarkdown(match[5])}
			</Text>
		)
	if (match[6] !== undefined)
		return (
			<Text key={key} style={styles.italic}>
				{renderMarkdown(match[6])}
			</Text>
		)
	if (match[7] !== undefined)
		return (
			<Text key={key} style={[brand, styles.bold]}>
				{userName(match[7])}
			</Text>
		)
	if (match[8] !== undefined)
		return (
			<Text key={key} style={brand}>
				{channelName(match[8])}
			</Text>
		)
	if (match[9] !== undefined)
		return (
			<Text key={key} style={brand}>
				{'@role'}
			</Text>
		)
	if (match[10] !== undefined)
		return (
			<Text key={key} style={{ color: colors.TEXT_MUTED }}>
				{formatStamp(match[10], match[11])}
			</Text>
		)
	if (match[13] !== undefined)
		return (
			<Image
				key={key}
				source={{ uri: emojiUrl(match[12], match[13]) }}
				style={styles.emoji}
			/>
		)
	if (match[14] !== undefined) {
		const url = match[14]
		return (
			<Text
				key={key}
				style={[brand, { textDecorationLine: 'underline' }]}
				onPress={() => {
					void Linking.openURL(url)
				}}
			>
				{url}
			</Text>
		)
	}
	return match[0]
}

/** turns discord message text into styled react nodes, plain text stays plain */
export function renderMarkdown(content: string): ReactNode[] {
	const pattern = new RegExp(PATTERN_SOURCE, 'g')
	const out: ReactNode[] = []
	let cursor = 0
	let key = 0
	let match = pattern.exec(content)
	while (match !== null) {
		if (match.index > cursor) out.push(content.slice(cursor, match.index))
		out.push(token(match, key++))
		cursor = match.index + match[0].length
		match = pattern.exec(content)
	}
	if (cursor < content.length) out.push(content.slice(cursor))
	return out
}
