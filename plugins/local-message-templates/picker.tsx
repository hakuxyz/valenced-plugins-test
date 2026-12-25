import { Design } from '@valenced/discord/design'
import { useEffect, useMemo, useState } from 'react'
import * as RN from 'react-native'
const Pressable: any = (RN as any).Pressable ?? (RN as any).TouchableOpacity ?? 'Pressable'
const ScrollView: any = (RN as any).ScrollView ?? (RN as any).View ?? 'ScrollView'
const StyleSheet: any = (RN as any).StyleSheet ?? { create: (x: any) => x, hairlineWidth: 1, absoluteFillObject: {} }
const View: any = (RN as any).View ?? 'View'
import {
	addTemplate,
	filterTemplates,
	removeTemplate,
	togglePin,
	updateTemplate,
	type Template,
	type TemplateStore,
} from './store'

const { Button, TableRow, TableRowGroup, Text, TextInput } = Design

type Mode = { kind: 'list' } | { kind: 'edit'; id?: string }

interface Props {
	visible: boolean
	store: TemplateStore
	onClose: () => void
	onInsert: (content: string) => void
	onChange: (next: TemplateStore) => void
}

function preview(text: string): string {
	const line = text.replace(/\s+/g, ' ').trim()
	return line.length > 80 ? `${line.slice(0, 77)}...` : line
}

export default function TemplatePicker({ visible, store, onClose, onInsert, onChange }: Props) {
	const [query, setQuery] = useState('')
	const [mode, setMode] = useState<Mode>({ kind: 'list' })
	const [title, setTitle] = useState('')
	const [content, setContent] = useState('')

	useEffect(() => {
		if (!visible) {
			setQuery('')
			setMode({ kind: 'list' })
			setTitle('')
			setContent('')
		}
	}, [visible])

	const items = useMemo(() => filterTemplates(store.templates, query), [store.templates, query])

	function openNew() {
		setTitle('')
		setContent('')
		setMode({ kind: 'edit' })
	}

	function openEdit(t: Template) {
		setTitle(t.title)
		setContent(t.content)
		setMode({ kind: 'edit', id: t.id })
	}

	function save() {
		if (!content.trim()) return
		if (mode.kind !== 'edit') return
		if (mode.id) onChange(updateTemplate(store, mode.id, { title, content }))
		else onChange(addTemplate(store, { title, content }))
		setMode({ kind: 'list' })
		setTitle('')
		setContent('')
	}

	function del(id: string) {
		onChange(removeTemplate(store, id))
		if (mode.kind === 'edit' && mode.id === id) setMode({ kind: 'list' })
	}

	function pin(id: string) {
		onChange(togglePin(store, id))
	}

	const editing = mode.kind === 'edit'
	const editingItem = editing && mode.id ? store.templates.find(t => t.id === mode.id) : undefined

	if (!visible) return null
	return (
		<View style={styles.overlay}>
			<Pressable style={styles.backdrop} onPress={onClose} />
			<View style={styles.sheet}>
					<View style={styles.header}>
						<Text variant="heading-lg/semibold" style={styles.white}>
							{editing ? (editingItem ? 'Edit template' : 'New template') : 'Templates'}
						</Text>
						<View style={styles.headerActions}>
							{!editing ? (
								<Button size="sm" text="New" onPress={openNew} />
							) : (
								<Button size="sm" variant="secondary" text="Back" onPress={() => setMode({ kind: 'list' })} />
							)}
						</View>
					</View>

					{editing ? (
						<ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
							<TableRowGroup title="Title">
								<View style={styles.pad}>
									<TextInput value={title} onChange={setTitle as any} placeholder="Template title" />
								</View>
							</TableRowGroup>
							<View style={{ height: 12 }} />
							<TableRowGroup title="Content">
								<View style={styles.pad}>
									<TextInput
										value={content}
										onChange={setContent as any}
										placeholder="Text to insert"
										multiline
									/>
								</View>
							</TableRowGroup>
							<View style={styles.row}>
								<Button text="Save" onPress={save} disabled={!content.trim()} />
								{editingItem ? (
									<Button variant="destructive" text="Delete" onPress={() => del(editingItem.id)} />
								) : null}
							</View>
						</ScrollView>
					) : (
						<>
							<View style={styles.search}>
								<TextInput value={query} onChange={setQuery as any} placeholder="Search templates" />
							</View>
							<ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
								{items.length === 0 ? (
									<Text variant="text-md/normal" style={styles.muted}>
										{store.templates.length === 0
											? 'No templates yet. Tap New to add one.'
											: 'No templates match your search.'}
									</Text>
								) : (
									<TableRowGroup title={`Templates (${items.length})`}>
										{items.map(t => (
											<TemplateRow
												key={t.id}
												item={t}
												onInsert={() => onInsert(t.content)}
												onEdit={() => openEdit(t)}
												onPin={() => pin(t.id)}
											/>
										))}
									</TableRowGroup>
								)}
							</ScrollView>
						</>
					)}
				</View>
		</View>
	)
}

function TemplateRow({
	item,
	onInsert,
	onEdit,
	onPin,
}: {
	key?: string
	item: Template
	onInsert: () => void
	onEdit: () => void
	onPin: () => void
}) {
	return (
		<View style={styles.item}>
			<Pressable style={styles.itemMain} onPress={onInsert}>
				<Text variant="text-md/semibold" style={styles.white} numberOfLines={1}>
					{item.pinned ? '★ ' : ''}{item.title}
				</Text>
				<Text variant="text-sm/normal" style={styles.muted} numberOfLines={2}>
					{preview(item.content)}
				</Text>
			</Pressable>
			<View style={styles.itemActions}>
				<Pressable onPress={onPin} style={styles.smallBtn}>
					<Text variant="text-sm/semibold" style={styles.actionText}>{item.pinned ? 'Unpin' : 'Pin'}</Text>
				</Pressable>
				<Pressable onPress={onEdit} style={styles.smallBtn}>
					<Text variant="text-sm/semibold" style={styles.actionText}>Edit</Text>
				</Pressable>
			</View>
		</View>
	)
}

const styles = StyleSheet.create({
	overlay: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		justifyContent: 'flex-end',
		zIndex: 100,
	},
	backdrop: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		backgroundColor: 'rgba(0,0,0,0.45)',
	},
	sheet: {
		maxHeight: '82%',
		backgroundColor: '#1e1f22',
		borderTopLeftRadius: 16,
		borderTopRightRadius: 16,
		paddingBottom: 20,
	},
	header: {
		paddingHorizontal: 16,
		paddingTop: 14,
		paddingBottom: 10,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
	headerActions: {
		flexDirection: 'row',
		gap: 8,
	},
	search: {
		paddingHorizontal: 16,
		paddingBottom: 10,
	},
	body: {
		paddingHorizontal: 16,
	},
	bodyContent: {
		paddingBottom: 24,
	},
	pad: {
		padding: 8,
	},
	row: {
		flexDirection: 'row',
		gap: 10,
		marginTop: 14,
	},
	item: {
		paddingHorizontal: 12,
		paddingVertical: 10,
		borderTopWidth: StyleSheet.hairlineWidth,
		borderTopColor: '#3f4147',
	},
	itemMain: {
		gap: 2,
	},
	itemActions: {
		flexDirection: 'row',
		gap: 12,
		marginTop: 8,
	},
	smallBtn: {
		paddingVertical: 4,
	},
	actionText: {
		color: '#b5bac1',
	},
	white: {
		color: '#f2f3f5',
	},
	muted: {
		color: '#b5bac1',
	},
})
