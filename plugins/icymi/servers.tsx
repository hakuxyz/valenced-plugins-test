import Page from '@valenced/components/Page'
import { Design } from '@valenced/discord/design'
import { ReactNavigationNative } from '@valenced/externals/react-navigation'
import { useEffect, useState } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { listGuilds } from './data'
import { ServerRoute } from './routes'
import { currentSettings, LEVEL_LABEL, serverLevel } from './shared'
import type { GuildEntry } from './data'

const { TableRow, TableRowGroup, Text } = Design

const styles = StyleSheet.create({
	hint: { opacity: 0.6, marginTop: 12 },
})

export default function ServersScreen() {
	const navigation = ReactNavigationNative.useNavigation()
	const settings = currentSettings()
	const [guilds, setGuilds] = useState<GuildEntry[]>([])

	useEffect(() => {
		try {
			setGuilds(listGuilds())
		} catch {
			setGuilds([])
		}
	}, [])

	return (
		<ScrollView>
			<Page>
				<TableRowGroup
					title="Servers"
					description="Pick a server to choose how much of it shows up in ICYMI."
				>
					{guilds.map(guild => {
						const shown = settings.serverEnabled?.[guild.id] ?? true
						return (
							<TableRow
								key={guild.id}
								label={guild.name}
								subLabel={
									shown
										? LEVEL_LABEL[serverLevel(settings, guild.id)]
										: 'Hidden'
								}
								arrow
								onPress={() =>
									navigation.navigate(ServerRoute, { guildId: guild.id })
								}
							/>
						)
					})}
				</TableRowGroup>
				{guilds.length === 0 && (
					<Text variant="body-sm/normal" style={styles.hint}>
						Could not read your servers.
					</Text>
				)}
			</Page>
		</ScrollView>
	)
}
