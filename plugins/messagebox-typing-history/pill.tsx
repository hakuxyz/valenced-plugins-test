import { Design } from '@valenced/discord/design'
import { lookupGeneratedIconComponent } from '@valenced/utils/discord'
import { Fragment, useSyncExternalStore } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { pillTop } from './shared'
import {
	canRedo,
	canUndo,
	channelFor,
	currentSettings,
	getChatInputButton,
	lastApplied,
	redo,
	report,
	subscribe,
	undo,
} from './state'
import type { ViewStyle } from 'react-native'
import type { ButtonPosition, ButtonSize } from './shared'

const { Text } = Design

// Lookup throws for names Discord does not have, so never call it bare.
function iconComponent(...names: [string, ...string[]]) {
	try {
		return lookupGeneratedIconComponent(...names)
	} catch {
		return undefined
	}
}

const UndoIcon = iconComponent('UndoIcon')
const RedoIcon = iconComponent('RedoIcon') ?? iconComponent('Redo')

// Glyph fallback in case Discord has no undo/redo icon component.
function glyphIcon(label: string) {
	return function GlyphIcon({ style }: any) {
		const color = style?.tintColor ?? style?.color
		return (
			<Text
				variant="text-md/semibold"
				style={[
					{ fontSize: 20, lineHeight: 24, textAlign: 'center' },
					color ? { color } : null,
				]}
			>
				{label}
			</Text>
		)
	}
}

const UndoGlyphIcon = glyphIcon('↶')
const RedoGlyphIcon = glyphIcon('↷')

interface Props {
	channelId: string
}

/** Geometry of the pill for one button size. */
interface Metrics {
	/** Width of a single button. */
	width: number
	/** Height of a single button. */
	height: number
	fontSize: number
	lineHeight: number
	/** Padding of the pill around the buttons. */
	padH: number
	padV: number
	/** Radius of the pill. */
	radius: number
	/** Height of the divider between the buttons. */
	divider: number
}

const METRICS: Record<ButtonSize, Metrics> = {
	small: {
		width: 22,
		height: 18,
		fontSize: 12,
		lineHeight: 14,
		padH: 2,
		padV: 1,
		radius: 11,
		divider: 10,
	},
	normal: {
		width: 28,
		height: 24,
		fontSize: 15,
		lineHeight: 18,
		padH: 2,
		padV: 2,
		radius: 14,
		divider: 14,
	},
	large: {
		width: 34,
		height: 29,
		fontSize: 18,
		lineHeight: 22,
		padH: 3,
		padV: 3,
		radius: 17,
		divider: 18,
	},
	extraLarge: {
		width: 42,
		height: 36,
		fontSize: 22,
		lineHeight: 26,
		padH: 4,
		padV: 4,
		radius: 22,
		divider: 24,
	},
}

/** Gap between the pill and the message box, same for every size. */
const GAP = 6
/** Inset matching the message box padding. */
const INSET = 16

/** Horizontal placement of the pill above the message box. */
function positionStyle(position: ButtonPosition, metrics: Metrics): ViewStyle {
	switch (position) {
		case 'left':
			return { left: INSET }
		case 'center': {
			const halfWidth = metrics.width + metrics.padH + 0.5
			return { left: '50%', transform: [{ translateX: -halfWidth }] }
		}
		default:
			return { right: INSET }
	}
}

/** Snapshot is a string so React can compare it by value. */
function snapshot(channelId: string) {
	const settings = currentSettings()
	return `${settings.buttons ? 1 : 0}${settings.gestures ? 1 : 0}${settings.size}${settings.pillVisibility}${settings.position}${settings.placement}${settings.raiseBy}${getChatInputButton() ? 1 : 0}${canUndo(channelId) ? 1 : 0}${canRedo(channelId) ? 1 : 0}`
}

function Button({
	label,
	accessibilityLabel,
	available,
	onPress,
	metrics,
}: {
	label: string
	accessibilityLabel: string
	/** Whether there is history to act on. The button stays pressable so a
	 * tap always reports what happened. */
	available: boolean
	onPress: () => void
	metrics: Metrics
}) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel}
			onPress={onPress}
			style={({ pressed }) => [
				styles.button,
				{
					width: metrics.width,
					height: metrics.height,
					borderRadius: metrics.height / 2,
				},
				pressed && styles.pressed,
				!available && styles.disabled,
			]}
		>
			<Text
				variant="text-sm/semibold"
				style={[
					styles.glyph,
					{ fontSize: metrics.fontSize, lineHeight: metrics.lineHeight },
				]}
			>
				{label}
			</Text>
		</Pressable>
	)
}

/**
 * Small undo and redo pill that floats above the message box.
 * Re-renders whenever the channel history or the settings change.
 */
export default function TypingHistoryPill({ channelId }: Props) {
	const settings = currentSettings()
	const metrics = METRICS[settings.size] ?? METRICS.normal
	const state = useSyncExternalStore(
		subscribe,
		() => snapshot(channelFor(channelId)),
		() => snapshot(channelFor(channelId)),
	)

	const canGoBack = state[state.length - 2] === '1'
	const canGoForward = state[state.length - 1] === '1'

	if (
		settings.pillVisibility === 'whenAvailable' &&
		!canGoBack &&
		!canGoForward
	)
		return null

	const run = (action: 'undo' | 'redo') => {
		const channel = channelFor(channelId)
		const ok = action === 'undo' ? undo(channel) : redo(channel)
		report(action, channel, ok, ok ? lastApplied() : undefined)
	}

	const inline = settings.placement === 'inline'

	// Native action buttons, so button-menu plugins can gather them
	// like any other chat bar button. No dependency: without such a
	// plugin they simply sit in the message box row. No active prop:
	// undo/redo are momentary actions, and button menus would
	// otherwise render them as on/off switches.
	const ActionButton = inline ? getChatInputButton() : undefined
	if (ActionButton) {
		return (
			<Fragment>
				<ActionButton
					accessibilityLabel="Undo typing"
					IconComponent={UndoIcon ?? UndoGlyphIcon}
					onPress={() => run('undo')}
				/>
				<ActionButton
					accessibilityLabel="Redo typing"
					IconComponent={RedoIcon ?? RedoGlyphIcon}
					onPress={() => run('redo')}
				/>
			</Fragment>
		)
	}

	return (
		<View
			style={[
				styles.pill,
				// Inline sits in the message box row like a regular button,
				// so plugins that gather row buttons into a menu can find it.
				inline
					? styles.inline
					: [
							positionStyle(settings.position, metrics),
							{
								top: pillTop(
									metrics.height,
									metrics.padV,
									GAP,
									settings.raiseBy,
								),
							},
						],
				{
					borderRadius: metrics.radius,
					paddingHorizontal: metrics.padH,
					paddingVertical: metrics.padV,
				},
			]}
			pointerEvents={inline ? 'auto' : 'box-none'}
		>
			<Button
				label="↶"
				accessibilityLabel="Undo typing"
				available={settings.buttons && canGoBack}
				onPress={() => run('undo')}
				metrics={metrics}
			/>
			<View style={[styles.divider, { height: metrics.divider }]} />
			<Button
				label="↷"
				accessibilityLabel="Redo typing"
				available={settings.buttons && canGoForward}
				onPress={() => run('redo')}
				metrics={metrics}
			/>
		</View>
	)
}

const styles = StyleSheet.create({
	pill: {
		position: 'absolute',
		// Horizontal placement comes from positionStyle().
		zIndex: 5,
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: '#2b2d31',
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: '#1e1f22',
	},
	inline: {
		position: 'relative',
		alignSelf: 'center',
	},
	button: {
		alignItems: 'center',
		justifyContent: 'center',
	},
	pressed: {
		backgroundColor: '#3f4147',
	},
	disabled: {
		opacity: 0.35,
	},
	glyph: {
		color: '#dbdee1',
	},
	divider: {
		width: StyleSheet.hairlineWidth,
		backgroundColor: '#3f4147',
	},
})
