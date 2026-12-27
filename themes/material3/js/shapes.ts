import { getModules } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'

type Cleanup = (...fns: Array<() => unknown>) => void

type RadiusTokens = {
	radii: Record<string, number>
	modules?: {
		button?: { BORDER_RADIUS?: number; BORDER_RADIUS_LG?: number }
	}
}

// material 3 expressive corner sizes
const ExpressiveRadii: Record<string, number> = {
	xs: 8,
	sm: 12,
	md: 16,
	lg: 24,
	xl: 28,
	xxl: 36,
}

// rounder corners and pill buttons, restored on cleanup
export function patchShapes(cleanup: Cleanup) {
	cleanup(
		getModules(
			withProps('RawColor', 'SemanticColor'),
			mod => {
				const tokens = (mod as { default?: RadiusTokens }).default
				if (!tokens?.radii) return

				const radii = tokens.radii
				const originalRadii = { ...radii }
				Object.assign(radii, ExpressiveRadii)
				cleanup(() => Object.assign(radii, originalRadii))

				const button = tokens.modules?.button
				if (typeof button?.BORDER_RADIUS !== 'number') return
				const originalButton = {
					radius: button.BORDER_RADIUS,
					radiusLg: button.BORDER_RADIUS_LG,
				}
				button.BORDER_RADIUS = 999
				button.BORDER_RADIUS_LG = 999
				cleanup(() => {
					button.BORDER_RADIUS = originalButton.radius
					button.BORDER_RADIUS_LG = originalButton.radiusLg
				})
			},
			{ cached: true },
		),
	)
}
