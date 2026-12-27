import { getAssetIdByName, getAssets } from '@valenced/assets'
import { Design } from '@valenced/discord/design'
import { RootNavigationRef } from '@valenced/discord/modules/main_tabs_v2'
import { getModuleWithImportedPath } from '@valenced/discord/utils/modules/finders'
import { instead } from '@valenced/patcher'
import { FeedRoute } from './routes'
import type { PluginCleanupApi } from '@valenced/plugins/types'
import type * as React from 'react'

const { IconButton } = Design

// exact names first, then any asset that looks like a bolt
const BOLT_ASSET_NAMES = [
	'BoltIcon',
	'LightningIcon',
	'FlashIcon',
	'ThunderIcon',
	'ZapIcon',
	'IcymiIcon',
]

let resolvedBolt: number | undefined
let scanned = false

/** shortcut: scans assets once on first use; if discord registers them later the bolt stays hidden until the plugin reloads */
function boltAssetId(): number | undefined {
	if (resolvedBolt !== undefined) return resolvedBolt
	if (scanned) return undefined
	scanned = true

	for (const name of BOLT_ASSET_NAMES) {
		const id = getAssetIdByName(name)
		if (typeof id === 'number' && id > 0) {
			resolvedBolt = id
			return id
		}
	}

	try {
		for (const asset of getAssets()) {
			if (/^(icymi|bolt|lightn|flash|thunder|zap)/i.test(asset.name ?? '')) {
				resolvedBolt = asset.id
				return asset.id
			}
		}
	} catch {}

	return undefined
}

type Notifications = {
	type(props: { hasNameplate?: boolean }): React.ReactNode
}

/** Appends an ICYMI bolt button to the you bar, following the YouBarNotificationsButton wrap. */
export function patchYouBar(
	cleanup: PluginCleanupApi,
	reportError: (message: string) => void,
) {
	cleanup(
		getModuleWithImportedPath<{ default: Notifications }>(
			'modules/main_tabs_v2/native/you_bar/YouBarNotificationsButton.tsx',
			module => {
				if (typeof module.default?.type !== 'function') {
					reportError('You bar shortcut is unavailable.')
					return
				}
				cleanup(
					instead(module.default, 'type', function (args, original) {
						const notification = Reflect.apply(original, this, args)
						// a bare result has no container to hang a button on, wrap nothing
						if (notification == null) return notification
						const icon = boltAssetId()
						if (icon === undefined) return notification
						const variant = args[0]?.hasNameplate
							? 'secondary-overlay'
							: 'tertiary'
						// discord hands us <Container><Button/></Container>; reuse that
						// container so spacing matches the neighbouring you bar buttons
						const element = notification as React.ReactElement
						const Container = element.type as any
						const originalProps = (element.props as any)?.children?.props ?? {}
						if (typeof Container !== 'function') return notification
						return (
							<>
								{notification}
								<Container key="icymi-bolt">
									<IconButton
										size={originalProps.size ?? 'sm'}
										variant={originalProps.variant ?? variant}
										icon={icon}
										accessibilityLabel="ICYMI"
										onPress={() =>
											RootNavigationRef.getRootNavigationRef()?.navigate(
												'settings',
												{ screen: FeedRoute },
											)
										}
									/>
								</Container>
							</>
						)
					}),
				)
			},
		),
	)
}
