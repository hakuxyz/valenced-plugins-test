import Page from '@valenced/components/Page'
import { Design } from '@valenced/discord/design'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import {
	makeCustomPlatform,
	matchesPlatform,
	mergeSettings,
	normalizeReplacement,
	PLATFORMS,
	parseSourceHost,
} from './shared'
import type { PluginSettingsComponent } from '@valenced/plugins/types'
import type { ComponentProps } from 'react'
import type {
	CustomPlatform,
	PlatformKey,
	PlatformSetting,
	Settings,
} from './shared'

const { Button, TableRow, TableRowGroup, TableSwitchRow, Text, TextInput } =
	Design

type Props = ComponentProps<PluginSettingsComponent<{ jsonStorage: Settings }>>

export default function SettingsComponent({
	api: { jsonStorage: storage },
}: Props) {
	const settings = mergeSettings(storage.use())
	const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set())
	const [adding, setAdding] = useState(false)
	const [name, setName] = useState('')
	const [source, setSource] = useState('')
	const [fixDomain, setFixDomain] = useState('')

	const update = (patch: Partial<Settings>) => {
		storage.set(patch)
	}

	const updatePlatform = (
		key: PlatformKey,
		patch: Partial<PlatformSetting>,
	) => {
		const current = mergeSettings(storage.cache)
		storage.set({
			platforms: {
				...current.platforms,
				[key]: { ...current.platforms[key], ...patch },
			},
		})
	}

	const updateCustom = (id: string, patch: Partial<CustomPlatform>) => {
		const current = mergeSettings(storage.cache)
		storage.set({
			custom: current.custom.map(entry =>
				entry.id === id ? { ...entry, ...patch } : entry,
			),
		})
	}

	const toggleCollapsed = (key: string) => {
		setCollapsed(prev => {
			const next = new Set(prev)
			if (next.has(key)) next.delete(key)
			else next.add(key)
			return next
		})
	}

	const collapseRow = (key: string) => (
		<TableRow
			label={collapsed.has(key) ? 'Expand' : 'Collapse'}
			arrow
			onPress={() => toggleCollapsed(key)}
		/>
	)

	const sourceHost = parseSourceHost(source)
	const sourceDuplicate = sourceHost
		? PLATFORMS.some(platform => matchesPlatform(sourceHost, platform.key)) ||
			settings.custom.some(entry => entry.source === sourceHost)
		: false
	const fixInvalid =
		fixDomain.trim().length > 0 && !normalizeReplacement(fixDomain, '')
	const formValid =
		name.trim().length > 0 &&
		sourceHost !== undefined &&
		!sourceDuplicate &&
		normalizeReplacement(fixDomain, '') !== undefined

	const resetForm = () => {
		setName('')
		setSource('')
		setFixDomain('')
	}

	const addCustom = () => {
		const created = makeCustomPlatform(
			`${sourceHost ?? 'custom'}-${Date.now().toString(36)}`,
			name,
			source,
			fixDomain,
		)
		if (!created) return
		const current = mergeSettings(storage.cache)
		storage.set({ custom: [...current.custom, created] })
		resetForm()
		setAdding(false)
		setCollapsed(prev => {
			const next = new Set(prev)
			next.delete(created.id)
			return next
		})
	}

	return (
		<ScrollView keyboardShouldPersistTaps="handled">
			<Page>
				<Text variant="text-md/normal" style={{ marginBottom: 12 }}>
					Rewrite social media links before you send or edit a message. Each
					platform has its own switch and its own replacement link.
				</Text>

				<TableRowGroup title="General">
					<TableSwitchRow
						label="Enable FixLinks"
						subLabel="Rewrite links when messages are sent."
						value={settings.enabled}
						onValueChange={enabled => update({ enabled })}
					/>
					<TableSwitchRow
						label="Rewrite edited messages"
						subLabel="Apply the same rules when a message is edited."
						value={settings.rewriteEdits}
						disabled={!settings.enabled}
						onValueChange={rewriteEdits => update({ rewriteEdits })}
					/>
				</TableRowGroup>

				{PLATFORMS.map(platform => {
					const current = settings.platforms[platform.key]
					const raw = current.domain.trim()
					const invalid =
						raw.length > 0 &&
						normalizeReplacement(raw, platform.defaultDomain) === undefined
					const open = !collapsed.has(platform.key)

					return (
						<TableRowGroup title={platform.label} key={platform.key}>
							{collapseRow(platform.key)}
							{open && (
								<>
									<TableSwitchRow
										label={`Fix ${platform.label}`}
										subLabel={platform.source}
										value={current.enabled}
										disabled={!settings.enabled}
										onValueChange={enabled =>
											updatePlatform(platform.key, { enabled })
										}
									/>
									<TextInput
										label="Replacement link"
										placeholder={platform.defaultDomain}
										defaultValue={current.domain}
										status={invalid ? 'error' : 'default'}
										errorMessage={
											invalid
												? 'Use a domain like fxtwitter.com or a full URL.'
												: undefined
										}
										onChange={domain =>
											updatePlatform(platform.key, { domain })
										}
									/>
									<View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
										<Text variant="text-xs/normal" style={{ opacity: 0.6 }}>
											Default: {platform.defaultDomain}. Leave empty to use the
											default. You can also enter your own instance URL, for
											example https://fx.example.com/prefix.
										</Text>
									</View>
								</>
							)}
						</TableRowGroup>
					)
				})}

				{settings.custom.map(custom => {
					const raw = custom.domain.trim()
					const invalid =
						raw.length > 0 &&
						normalizeReplacement(raw, custom.defaultDomain) === undefined
					const open = !collapsed.has(custom.id)

					return (
						<TableRowGroup title={custom.label} key={custom.id}>
							{collapseRow(custom.id)}
							{open && (
								<>
									<TableSwitchRow
										label={`Fix ${custom.label}`}
										subLabel={`Rewrites ${custom.source} links`}
										value={custom.enabled}
										disabled={!settings.enabled}
										onValueChange={enabled =>
											updateCustom(custom.id, { enabled })
										}
									/>
									<TextInput
										label="Replacement link"
										placeholder={custom.defaultDomain}
										defaultValue={custom.domain}
										status={invalid ? 'error' : 'default'}
										errorMessage={
											invalid
												? 'Use a domain like fxtwitter.com or a full URL.'
												: undefined
										}
										onChange={domain => updateCustom(custom.id, { domain })}
									/>
									<View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
										<Text variant="text-xs/normal" style={{ opacity: 0.6 }}>
											Default: {custom.defaultDomain}. Leave empty to use the
											default. You can also enter your own instance URL, for
											example https://fx.example.com/prefix.
										</Text>
									</View>
								</>
							)}
						</TableRowGroup>
					)
				})}

				<TableRowGroup title="Custom links">
					{adding ? (
						<>
							<TextInput
								label="Name"
								placeholder="Example"
								value={name}
								onChange={setName}
							/>
							<TextInput
								label="Default link"
								placeholder="example.com"
								value={source}
								status={
									source.trim().length > 0 &&
									(sourceHost === undefined || sourceDuplicate)
										? 'error'
										: 'default'
								}
								errorMessage={
									sourceDuplicate
										? 'This domain is already covered above.'
										: source.trim().length > 0 && sourceHost === undefined
											? 'Use a domain like example.com or a full URL.'
											: undefined
								}
								onChange={setSource}
							/>
							<TextInput
								label="Fix link"
								placeholder="fixexample.com"
								value={fixDomain}
								status={fixInvalid ? 'error' : 'default'}
								errorMessage={
									fixInvalid
										? 'Use a domain like fixexample.com or a full URL.'
										: undefined
								}
								onChange={setFixDomain}
							/>
							<View
								style={{ paddingHorizontal: 16, paddingVertical: 10, gap: 8 }}
							>
								<Button
									text="Add link"
									variant="primary"
									disabled={!formValid}
									onPress={addCustom}
								/>
								<Button
									text="Cancel"
									variant="secondary"
									onPress={() => {
										resetForm()
										setAdding(false)
									}}
								/>
							</View>
						</>
					) : (
						<TableRow
							label="Add new link"
							arrow
							onPress={() => setAdding(true)}
						/>
					)}
				</TableRowGroup>
			</Page>
		</ScrollView>
	)
}
