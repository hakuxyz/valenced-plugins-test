
import { Design } from '@valenced/discord/design'
import { useMemo, useState } from 'react'
import * as RN from 'react-native'
const ScrollView: any = (RN as any).ScrollView ?? (RN as any).View ?? 'ScrollView'
const StyleSheet: any = (RN as any).StyleSheet ?? { create: (x: any) => x, hairlineWidth: 1, absoluteFillObject: {} }
const View: any = (RN as any).View ?? 'View'
import { addTemplate, filterTemplates, removeTemplate, togglePin, updateTemplate } from './store'
import { getStore, setStore } from './state'

const { Button, TableRowGroup, Text, TextInput } = Design

export default function SettingsComponent() {
	const store = getStore()
	const [query, setQuery] = useState('')
	const [title, setTitle] = useState('')
	const [content, setContent] = useState('')
	const [editingId, setEditingId] = useState<string | undefined>()

	const items = useMemo(() => filterTemplates(store.templates, query), [store.templates, query])

	function save() {
		if (!content.trim()) return
		if (editingId) setStore(updateTemplate(store, editingId, { title, content }))
		else setStore(addTemplate(store, { title, content }))
		setTitle('')
		setContent('')
		setEditingId(undefined)
	}

	function startEdit(id: string) {
		const t = store.templates.find(x => x.id === id)
		if (!t) return
		setEditingId(id)
		setTitle(t.title)
		setContent(t.content)
	}

	return (
		<View style={{ flex: 1 }}>
			<ScrollView contentContainerStyle={styles.content}>
				<TableRowGroup title="How it works">
					<View style={styles.pad}>
						<Text variant="text-sm/normal" style={styles.muted}>
							Use the templates button in the chat bar to insert a saved template into the current message. Templates are stored locally on this device.
						</Text>
					</View>
				</TableRowGroup>

				<View style={{ height: 12 }} />
				<TableRowGroup title={editingId ? 'Edit template' : 'New template'}>
					<View style={styles.pad}>
						<TextInput value={title} onChange={setTitle as any} placeholder="Title" />
						<View style={{ height: 8 }} />
						<TextInput value={content} onChange={setContent as any} placeholder="Template text" multiline />
						<View style={styles.row}>
							<Button text={editingId ? 'Save changes' : 'Add template'} onPress={save} disabled={!content.trim()} />
							{editingId ? <Button variant="secondary" text="Cancel" onPress={() => { setEditingId(undefined); setTitle(''); setContent('') }} /> : null}
						</View>
					</View>
				</TableRowGroup>

				<View style={{ height: 12 }} />
				<TableRowGroup title={`Templates (${items.length})`}>
					<View style={styles.pad}>
						<TextInput value={query} onChange={setQuery as any} placeholder="Search" />
					</View>
					{items.map(t => (
						<View key={t.id} style={styles.item}>
							<Text variant="text-md/semibold" style={styles.white} numberOfLines={1}>{t.pinned ? '★ ' : ''}{t.title}</Text>
							<Text variant="text-sm/normal" style={styles.muted} numberOfLines={2}>{t.content}</Text>
							<View style={styles.row}>
								<Button size="sm" variant="secondary" text={t.pinned ? 'Unpin' : 'Pin'} onPress={() => setStore(togglePin(store, t.id))} />
								<Button size="sm" variant="secondary" text="Edit" onPress={() => startEdit(t.id)} />
								<Button size="sm" variant="destructive" text="Delete" onPress={() => setStore(removeTemplate(store, t.id))} />
							</View>
						</View>
					))}
					{items.length === 0 ? (
						<View style={styles.pad}><Text variant="text-sm/normal" style={styles.muted}>No templates found.</Text></View>
					) : null}
				</TableRowGroup>
			</ScrollView>
		</View>
	)
}

const styles = StyleSheet.create({
	content: { padding: 16, paddingBottom: 40 },
	pad: { padding: 12 },
	row: { flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' },
	item: { padding: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#3f4147', gap: 4 },
	white: { color: '#f2f3f5' },
	muted: { color: '#b5bac1' },
})
