const bundleExports = {}
;((e, t) => {
	Object.defineProperty(e, Symbol.toStringTag, { value: `Module` })
	function n(e) {
		return e.replace(/[A-Za-z0-9]/g, e => {
			var t = e.charCodeAt(0)
			return t >= 65 && t <= 90
				? String.fromCodePoint(120276 + t - 65)
				: t >= 97 && t <= 122
					? String.fromCodePoint(120302 + t - 97)
					: t >= 48 && t <= 57
						? String.fromCodePoint(120812 + t - 48)
						: e
		})
	}
	function r(e) {
		return e.replace(/[A-Za-z]/g, e => {
			var t = e.charCodeAt(0)
			return t >= 65 && t <= 90
				? String.fromCodePoint(120328 + t - 65)
				: t >= 97 && t <= 122
					? String.fromCodePoint(120354 + t - 97)
					: e
		})
	}
	function i(e) {
		return e.replace(/[A-Za-z]/g, e => {
			var t = e.charCodeAt(0)
			return t >= 65 && t <= 90
				? String.fromCodePoint(120380 + t - 65)
				: t >= 97 && t <= 122
					? String.fromCodePoint(120406 + t - 97)
					: e
		})
	}
	function a(e) {
		return e
			.split(``)
			.map(e =>
				e === ` ` ||
				e ===
					`
`
					? e
					: `${e}\u0336`,
			)
			.join(``)
	}
	function o(e) {
		return e
			.split(``)
			.map(e =>
				e === ` ` ||
				e ===
					`
`
					? e
					: `${e}\u0332`,
			)
			.join(``)
	}
	function s(e) {
		return e.replace(/[A-Za-z0-9]/g, e => {
			var t = e.charCodeAt(0)
			return t >= 65 && t <= 90
				? String.fromCodePoint(120432 + t - 65)
				: t >= 97 && t <= 122
					? String.fromCodePoint(120458 + t - 97)
					: t >= 48 && t <= 57
						? String.fromCodePoint(120822 + t - 48)
						: e
		})
	}
	function c(e, t = !1) {
		if (!e) return ``
		var c = e
		return (
			(c = c.replace(/\[([^\]]+)\]\([^)]+\)/g, `$1`)),
			(c = c.replace(/\|\|([\s\S]+?)\|\|/g, `$1`)),
			(c = c.replace(/```(?:[a-zA-Z0-9_-]+\n)?([\s\S]+?)```/g, (e, t) =>
				s(t.trim()),
			)),
			(c = c.replace(/`([^`\n]+)`/g, (e, t) => s(t))),
			(c = c.replace(/(?:\*\*\*|___)([\s\S]+?)(?:\*\*\*|___)/g, (e, t) =>
				i(t),
			)),
			(c = c.replace(/\*\*([\s\S]+?)\*\*/g, (e, t) => n(t))),
			(c = c.replace(/(?:^|[^\w*])\*([^*\n]+)\*(?=[^\w*]|$)/g, (e, t) =>
				e.replace(`*${t}*`, r(t)),
			)),
			(c = c.replace(/(?:^|[^\w_])_([^_\n]+)_(?=[^\w_]|$)/g, (e, t) =>
				e.replace(`_${t}_`, r(t)),
			)),
			(c = c.replace(/~~([\s\S]+?)~~/g, (e, t) => a(t))),
			(c = c.replace(/__([\s\S]+?)__/g, (e, t) => o(t))),
			(c = c.replace(/^>\s*/gm, ``)),
			(c = c.replace(/^#{1,3}\s+/gm, ``)),
			t && (c = n(c)),
			c
		)
	}
	function l() {
		try {
			if (typeof valenced < `u`) return valenced
		} catch {}
		try {
			if (typeof revenge < `u`) return revenge
		} catch {}
		return globalThis.valenced ?? globalThis.revenge
	}
	function u(...e) {
		try {
			var t = l(),
				n = t?.modules?.finders?.filters,
				r = t?.modules?.finders?.lookupModule
			if (!r || !n) return
			var i = r(n.withProps(...e))
			return i ? i[0] : void 0
		} catch {
			return
		}
	}
	function d(e) {
		try {
			var t = l()?.discord?.design?.Design
			if (t?.[e]) return t[e]
		} catch {}
		try {
			var n = l()?.react?.ReactNative
			if (n?.[e]) return n[e]
		} catch {}
		return u(e)?.[e]
	}
	function f(e, t) {
		var n = valenced.react.React.forwardRef((n, r) => {
			var i = d(e)
			if ((t && i && (i = i[t]), !i)) return null
			if (e === `TextInput`) {
				var { onChange: a, onChangeText: o, value: s, ...c } = n,
					l = e => {
						var t =
							typeof e == `string` ? e : (e?.nativeEvent?.text ?? e?.text ?? ``)
						typeof a == `function` && a(t), typeof o == `function` && o(t)
					}
				return valenced.react.React.createElement(i, {
					...c,
					ref: r,
					value: s ?? ``,
					onChange: l,
					onChangeText: l,
				})
			}
			return valenced.react.React.createElement(i, { ...n, ref: r })
		})
		return (
			(n.displayName = `Lazy${e}${t ? `_${t}` : ``}`),
			new Proxy(n, {
				get(n, r) {
					if (typeof r == `string` && n[r] !== void 0) return n[r]
					try {
						var i = d(e)
						if ((t && i && (i = i[t]), i && r in i)) return i[r]
					} catch {}
					return n[r]
				},
			})
		)
	}
	var p = f(`ActionSheet`),
		m = f(`BottomSheetTitleHeader`),
		h = f(`ActionSheetCloseButton`)
	f(`ActionSheetRow`),
		f(`ActionSheetRowGroup`),
		f(`TableRow`),
		f(`TableRow`, `Icon`),
		f(`TableRow`, `Arrow`),
		f(`TableRow`, `TrailingText`)
	var g = f(`TableRowGroup`),
		_ = f(`TableSwitchRow`)
	f(`TableRadioGroup`), f(`TableRadioRow`), f(`TableCheckboxRow`)
	var v = f(`Button`),
		y = f(`TextInput`),
		b = f(`Stack`)
	f(`Text`)
	var ee = f(`ScrollView`),
		te = f(`Image`),
		ne = f(`ActivityIndicator`)
	function x() {
		return (
			l()?.discord?.actions?.ActionSheetActionCreators ??
			u(`openLazy`, `hideActionSheet`) ??
			u(`showActionSheet`)
		)
	}
	function re(e, t, n = {}) {
		var r = x()
		r?.openLazy
			? r.openLazy(Promise.resolve({ default: e }), t, n)
			: r?.showActionSheet && r.showActionSheet({ key: t, content: e() })
	}
	function S(e) {
		var t = x()
		if (t?.hideActionSheet)
			try {
				t.hideActionSheet(e)
			} catch {
				t.hideActionSheet()
			}
	}
	function C() {
		try {
			if (typeof valenced < `u`) return valenced
		} catch {}
		return globalThis.valenced
	}
	function ie() {
		return (
			C()?.toasts || globalThis.toasts || globalThis.valenced?.toasts || void 0
		)
	}
	function w(e, t = `default`) {
		var n =
			typeof e == `string`
				? { content: e, variant: t }
				: { variant: `default`, ...e }
		try {
			var r = ie()
			if (typeof r?.show == `function`) {
				r.show(n)
				return
			}
			var i = C(),
				a = i?.react?.ReactNative || globalThis.ReactNative
			if (a?.ToastAndroid?.show) {
				var o = n.subtitle ? `${n.content}\n${n.subtitle}` : n.content
				a.ToastAndroid.show(o, a.ToastAndroid.SHORT)
				return
			}
			var s = i?.modules?.finders,
				c = s?.filters
			if (s?.lookupModule && c?.withProps) {
				var l = s.lookupModule(c.withProps(`showToast`))?.[0]
				if (typeof l?.showToast == `function`) {
					l.showToast(n.content)
					return
				}
			}
		} catch (e) {
			console.warn(`[Quote] Error showing toast:`, e)
		}
	}
	function T() {
		try {
			if (typeof valenced < `u`) return valenced
		} catch {}
		try {
			if (typeof revenge < `u`) return revenge
		} catch {}
		return globalThis.valenced ?? globalThis.revenge
	}
	function ae(e) {
		try {
			var t = T(),
				n =
					t?.externals?.ReactNativeClipboard?.Clipboard ??
					t?.externals?.ReactNativeClipboard ??
					t?.react?.ReactNative?.Clipboard
			if (typeof n?.setString == `function`)
				return (n.setString(e), w(`Quote link copied to clipboard!`), !0)
		} catch (e) {
			console.error(`[Quote] Error copying to clipboard:`, e)
		}
		return (w(`Failed to copy quote URL`), !1)
	}
	function E() {
		try {
			var e = T(),
				t = e?.discord?.flux?.Stores?.UserStore?.getCurrentUser?.()
			if (t?.id) return t.id
			var n = e?.everest?.getUserStore?.()
			if (typeof n?.getCurrentUser == `function`) {
				var r = n.getCurrentUser()
				if (r?.id) return r.id
			}
			var i = e?.modules?.finders
			if (i?.lookupModule && i?.filters?.withProps) {
				var a = i.lookupModule(i.filters.withProps(`getCurrentUser`))
				if (a)
					for (var o = 0; o < a.length; o++)
						try {
							var s = a[o]?.getCurrentUser?.()
							if (s?.id) return s.id
						} catch {}
			}
			return u(`getCurrentUser`)?.getCurrentUser?.()?.id || ``
		} catch {
			return ``
		}
	}
	function D() {
		try {
			var e = T()?.modules?.finders,
				t = e?.filters
			if (e?.lookupModule && t?.withProps) {
				var n = e.lookupModule(t.withProps(`sendMessage`, `editMessage`))
				if (n?.[0]?.sendMessage || n?.[0]?._sendMessage) return n[0]
				var r = e.lookupModule(t.withProps(`receiveMessage`, `sendMessage`))
				if (r?.[0]?.sendMessage || r?.[0]?._sendMessage) return r[0]
			}
		} catch {}
		return u(`sendMessage`, `editMessage`) ?? u(`sendMessage`)
	}
	function oe(e, t) {
		var n = k() || e
		if (!n || !t)
			return (w(`Failed to send quote: Missing channel ID or URL`), !1)
		try {
			var r = D(),
				i = (BigInt(Date.now() - 14200704e5) << 22n).toString(),
				a = {
					content: t,
					tts: !1,
					invalidEmojis: [],
					validNonShortcutEmojis: [],
				},
				o = { nonce: i }
			if (typeof r?._sendMessage == `function`)
				try {
					return (r._sendMessage(n, a, o), w(`Quote sent to channel!`), !0)
				} catch (e) {
					console.warn(`[Quote] _sendMessage failed, trying sendMessage:`, e)
				}
			if (typeof r?.sendMessage == `function`)
				try {
					return (r.sendMessage(n, a, !0, o), w(`Quote sent to channel!`), !0)
				} catch {
					try {
						return (
							r.sendMessage(n, a, void 0, o), w(`Quote sent to channel!`), !0
						)
					} catch (e) {
						console.warn(`[Quote] sendMessage fallback failed:`, e)
					}
				}
			var s = T()?.modules?.finders,
				c = s?.filters,
				l = s?.lookupModule?.(c?.withProps(`get`, `post`, `del`))?.[0]
			return l?.post
				? (l.post({
						url: `/channels/${n}/messages`,
						body: { content: t, tts: !1, nonce: i, flags: 0 },
					}),
					w(`Quote sent to channel!`),
					!0)
				: (w(`Failed to send quote: sendMessage action not found`), !1)
		} catch (e) {
			return (
				console.error(`[Quote] Error sending message:`, e),
				w(`Failed to send quote`),
				!1
			)
		}
	}
	function O(e, t, n) {
		var r = T()?.everest?.getGuildMemberStore?.() ?? u(`getMember`),
			i = e?.author ?? {},
			a = i?.id ?? ``,
			o = i?.username ?? `User`,
			s = e?.guild_id ?? e?.guildId,
			c = s && a && r?.getMember ? r.getMember(s, a) : null,
			l = c?.nick || i?.globalName || i?.username || `User`,
			d = ``
		if (typeof i?.getAvatarURL == `function`) d = i.getAvatarURL(s, 128)
		else if (c?.avatar && s)
			d = `https://cdn.discordapp.com/guilds/${s}/users/${a}/avatars/${c.avatar}.png?size=128`
		else if (i?.avatar)
			d = `https://cdn.discordapp.com/avatars/${a}/${i.avatar}.png?size=128`
		else if (a)
			try {
				d = `https://cdn.discordapp.com/embed/avatars/${(BigInt(a) >> 22n) % 6n}.png`
			} catch {
				d = `https://cdn.discordapp.com/embed/avatars/0.png`
			}
		else d = `https://cdn.discordapp.com/embed/avatars/0.png`
		d.includes(`.webp`) && (d = d.replace(`.webp`, `.png`))
		var f
		n?.url
			? (f = n.url)
			: n?.proxy_url
				? (f = n.proxy_url)
				: e?.attachments?.length &&
					(f = e.attachments[0].url || e.attachments[0].proxy_url)
		var p = e?.content || ``
		!p && n
			? (p = n.description || n.filename || `[Image]`)
			: !p && e?.attachments?.length
				? (p =
						e.attachments[0].description ||
						e.attachments[0].filename ||
						`[Image]`)
				: !p && e?.sticker_items?.length && (p = `:${e.sticker_items[0].name}:`)
		var m
		if (e?.referenced_message?.author) {
			var h = e.referenced_message.author
			m = h.globalName || h.username
		}
		var g
		c?.colorString && (g = c.colorString)
		var _ = /\|\|[\s\S]+?\|\|/.test(e?.content || ``),
			v =
				Array.isArray(e?.attachments) &&
				e.attachments.some(
					e => e?.spoiler || e?.filename?.startsWith(`SPOILER_`),
				),
			y = _ || v,
			b = k() || t || e?.channel_id || e?.channelId || ``
		return {
			text: p,
			username: o,
			displayName: l,
			avatarUrl: d,
			targetUserId: a,
			channelId: b,
			hasSpoilers: y,
			roleColor: g,
			replyAuthor: m,
			attachmentUrl: f,
		}
	}
	function k() {
		try {
			var e = T(),
				t = e?.discord?.flux?.Stores?.SelectedChannelStore,
				n = t?.getChannelId?.() || t?.getVoiceChannelId?.()
			if (n && typeof n == `string`) return n
			var r =
					e?.everest?.getSelectedChannelStore?.() ||
					e?.modules?.finders?.lookupModule?.(
						e.modules.finders.filters.withProps(
							`getChannelId`,
							`getVoiceChannelId`,
						),
					)?.[0] ||
					u(`getChannelId`, `getVoiceChannelId`),
				i = r?.getChannelId?.() || r?.getVoiceChannelId?.()
			if (i && typeof i == `string`) return i
		} catch {}
		return ``
	}
	function se(e, t) {
		var n = T(),
			r = n?.everest?.getUserStore?.() ?? u(`getUser`),
			i = e?.user || e
		typeof i == `string` && (i = r?.getUser?.(i) || { id: i })
		var a = i?.id || ``,
			o = i?.username || `User`,
			s = i?.globalName || i?.username || `User`,
			c = t || k() || ``,
			l = ``,
			d = !1,
			f,
			p
		try {
			var m = n?.everest?.getMessageStore?.() ?? u(`getMessages`, `getMessage`)
			if (c && a && m?.getMessages)
				for (
					var h = m.getMessages(c),
						g = h?.toArray?.() || h?._array || (Array.isArray(h) ? h : []),
						_ = g.length - 1;
					_ >= 0;
					_--
				) {
					var v = g[_]
					if (v?.author?.id === a && v?.content) {
						;(l = v.content),
							(d = /\|\|[\s\S]+?\|\|/.test(l)),
							v.referenced_message?.author &&
								(p =
									v.referenced_message.author.globalName ||
									v.referenced_message.author.username)
						break
					}
				}
		} catch {}
		var y = ``
		if (i?.avatar)
			y = `https://cdn.discordapp.com/avatars/${a}/${i.avatar}.png?size=128`
		else if (a)
			try {
				y = `https://cdn.discordapp.com/embed/avatars/${(BigInt(a) >> 22n) % 6n}.png`
			} catch {
				y = `https://cdn.discordapp.com/embed/avatars/0.png`
			}
		else y = `https://cdn.discordapp.com/embed/avatars/0.png`
		return {
			text: l || `No recent messages found`,
			username: o,
			displayName: s,
			avatarUrl: y,
			targetUserId: a,
			channelId: c,
			hasSpoilers: d,
			roleColor: f,
			replyAuthor: p,
		}
	}
	var A = `Make It A Quote`,
		j = {
			autoSend: !1,
			grayscale: !0,
			quotationMarks: !1,
			allowMedia: !0,
			allowReplies: !0,
			showWatermark: !1,
			watermark: A,
			color: `default`,
			layout: `classic`,
			quoteFont: `M PLUS Rounded 1c`,
		},
		M = { ...j },
		N = null,
		P = /* @__PURE__ */ new Set()
	function F(e) {
		;(N = e), e?.cache && (M = { ...j, ...e.cache })
	}
	async function I() {
		if (!N)
			try {
				var e
				try {
					typeof valenced < `u` && (e = valenced)
				} catch {}
				try {
					!e && typeof revenge < `u` && (e = revenge)
				} catch {}
				e || (e = globalThis.valenced ?? globalThis.revenge),
					(N = e?.plugins?.plugins?.[`rosie.quote`]?.api?.jsonStorage)
			} catch {}
		if (N)
			try {
				var t = N.cache ?? (await N.get?.())
				t && typeof t == `object` && ((M = { ...j, ...M, ...t }), L())
			} catch (e) {
				console.warn(`[Quote] Failed to load settings:`, e)
			}
	}
	function L() {
		for (var e of P) e()
	}
	function R(e) {
		L()
	}
	function ce(e) {
		return (
			P.add(e),
			() => {
				P.delete(e)
			}
		)
	}
	function z(e) {
		;(M = { ...M, ...e }), N?.set && N.set(M), L()
	}
	function B() {
		return {
			...valenced.react.React.useSyncExternalStore(ce, () => V()),
			updateSettings: z,
		}
	}
	function V() {
		var e = N?.cache
		if (!e)
			try {
				e = (globalThis.valenced ?? globalThis.revenge)?.plugins?.plugins?.[
					`rosie.quote`
				]?.api?.jsonStorage?.cache
			} catch {}
		if (!e && typeof N?.get == `function`)
			try {
				var t = N.get()
				t && typeof t == `object` && typeof t.then != `function` && (e = t)
			} catch {}
		return { ...j, ...M, ...(e && typeof e == `object` ? e : {}) }
	}
	var H = {
		...j,
		defaultSettings: {
			light: !1,
			color: !1,
			bold: !1,
			flip: !1,
			new: !1,
			gif: !1,
			watermark: !1,
			watermarkText: A,
		},
		zipline: { enabled: !1, host: `i.allyapp.cc`, token: `` },
	}
	function U() {
		var e = V()
		return {
			...H,
			...e,
			defaultSettings: {
				...H.defaultSettings,
				color: e.color !== 'default',
				watermark: e.showWatermark,
				watermarkText: e.watermark,
			},
		}
	}
	var le = new Proxy(
			{},
			{
				get(e, t) {
					return t === `cache`
						? U()
						: t === `use`
							? () => U()
							: t === `get`
								? async () => U()
								: t === `set`
									? async e => z(e)
									: N?.[t]
				},
			},
		),
		ue = `https://miq-backend.allyapp.workers.dev`,
		de = `https://api.voids.top/fakequote`,
		W = /* @__PURE__ */ new Map(),
		fe = 3e5
	function pe() {
		try {
			if (typeof valenced < `u`) return valenced
		} catch {}
		return globalThis.valenced
	}
	async function me(e, t, n) {
		if (!e) return { allowed: !0 }
		try {
			var r = E()
			if (r && e === r) return { allowed: !0 }
		} catch {}
		var i = `${e}:${t}:${n}`,
			a = W.get(i)
		if (a && Date.now() < a.expiry) return a.result
		try {
			var o = fetch(`${ue}/api/check`, {
					method: `POST`,
					headers: { 'Content-Type': `application/json` },
					body: JSON.stringify({ userId: e, hasSpoilers: t, isCustom: n }),
				}),
				s,
				c = new Promise(e => {
					s = setTimeout(() => e(null), 1200)
				}),
				l = await Promise.race([o, c])
			if ((s && clearTimeout(s), !l?.ok)) return { allowed: !0 }
			var u = await l.json()
			return (W.set(i, { result: u, expiry: Date.now() + fe }), u)
		} catch (e) {
			return (
				console.warn(
					`[Quote] Failed to check block status from Cloudflare:`,
					e,
				),
				{ allowed: !0 }
			)
		}
	}
	async function he(e, t, n) {
		if (!t?.trim()) return null
		try {
			var r = (n || `i.allyapp.cc`)
					.replace(/^https?:\/\//, ``)
					.replace(/\/$/, ``),
				i = new FormData()
			i.append(`file`, {
				uri: e,
				name: `quote-${Date.now()}.png`,
				type: `image/png`,
			})
			var a = await fetch(`https://${r}/api/upload`, {
				method: `POST`,
				headers: { authorization: t.trim() },
				body: i,
			})
			if (!a.ok)
				return (
					console.warn(
						`[Quote] Zipline upload responded with status:`,
						a.status,
					),
					null
				)
			var o = await a.json(),
				s = o?.files?.[0]?.url || o?.files?.[0]
			return typeof s == `string` ? s : null
		} catch (e) {
			return (
				console.warn(`[Quote] Failed to upload quote to Zipline:`, e), null
			)
		}
	}
	function ge() {
		try {
			var e = U()
			if (e?.zipline?.enabled && e.zipline.token?.trim())
				return {
					token: e.zipline.token.trim(),
					host: e.zipline.host || `i.allyapp.cc`,
				}
			var t = pe()?.jsonStorage?.getJsonStorage?.(`rosie.file-uploader`)?.cache,
				n = t?.uploaders?.zipline,
				r = (t?.token || n?.userKey)?.trim(),
				i = t?.host || n?.customDomain || n?.apiUrl
			if (r) return { token: r, host: i || `i.allyapp.cc` }
		} catch {}
		return null
	}
	async function _e(e) {
		try {
			var t = {
				text: c(e.text || `...`, !!e.bold),
				avatar: e.avatar,
				username: e.username,
				display_name: e.display_name,
				color: !!e.color,
			}
			e.watermark?.trim() && (t.watermark = e.watermark.trim()),
				e.light && (t.light = !0),
				e.flip && (t.flip = !0),
				e.new && (t.new = !0),
				e.gif && (t.gif = !0)
			var n = U()?.apiUrl?.trim() || `https://quote.allyapp.cc/fakequote`,
				r = null
			try {
				r = await fetch(n, {
					method: `POST`,
					headers: { 'Content-Type': `application/json` },
					body: JSON.stringify(t),
				})
			} catch (e) {
				console.warn(`[Quote] Primary API failed, trying fallback:`, e)
			}
			// http errors do not throw, so also fall back on a bad status
			if (!r?.ok && n !== `https://api.voids.top/fakequote`) {
				try {
					r = await fetch(de, {
						method: `POST`,
						headers: { 'Content-Type': `application/json` },
						body: JSON.stringify(t),
					})
				} catch {}
			}
			if (!r?.ok)
				return {
					success: !1,
					error:
						(await r?.text().catch(() => `Unknown API error`)) ||
						`Failed to connect to Quote API`,
				}
			var i = await r.json()
			if (!i?.success || !i?.url)
				return { success: !1, error: i?.error || `Quote generation failed` }
			var a = { success: !0, url: i.url },
				o = ge()
			if (o) {
				var s = await he(i.url, o.token, o.host)
				s && (a.ziplineUrl = s)
			}
			return a
		} catch (e) {
			return { success: !1, error: String(e) }
		}
	}
	var G = `MakeItAQuoteSheet`
	function ve({ initialInfo: e }) {
		var n =
				le.use?.()?.defaultSettings ??
				le.cache?.defaultSettings ??
				H.defaultSettings,
			[r, i] = valenced.react.React.useState(!!n.light),
			[a, o] = valenced.react.React.useState(!!n.color),
			[s, c] = valenced.react.React.useState(!!n.bold),
			[l, u] = valenced.react.React.useState(!!n.flip),
			[d, f] = valenced.react.React.useState(!!n.new),
			[x, re] = valenced.react.React.useState(!!n.gif),
			[C, ie] = valenced.react.React.useState(!!n.watermark),
			[T, E] = valenced.react.React.useState(
				n.watermarkText || `Make It A Quote`,
			),
			[D, O] = valenced.react.React.useState(!1),
			[k, se] = valenced.react.React.useState(e.text),
			[A, j] = valenced.react.React.useState(e.displayName),
			[M, N] = valenced.react.React.useState(e.username),
			[P, F] = valenced.react.React.useState(e.avatarUrl),
			[I, L] = valenced.react.React.useState(null),
			[R, ce] = valenced.react.React.useState(!1),
			[z, B] = valenced.react.React.useState(!1),
			[V, U] = valenced.react.React.useState(!1),
			ue =
				D &&
				(k !== e.text ||
					A !== e.displayName ||
					M !== e.username ||
					P !== e.avatarUrl),
			de = () => ({
				text: k || `...`,
				avatar: P,
				username: M,
				display_name: A,
				color: !!a,
				watermark: C ? T.trim() : ``,
				light: !!r,
				bold: !!s,
				flip: !!l,
				new: !!d,
				gif: !!x,
			}),
			W = async () => {
				B(!0)
				try {
					var t = me(e.targetUserId, e.hasSpoilers, ue),
						n = _e(de()),
						[r, i] = await Promise.all([t, n])
					if (!r.allowed)
						return (
							w(
								r.reason ||
									`This user has disallowed quotes of their messages.`,
							),
							B(!1),
							null
						)
					if (i.success && i.url) {
						var a = i.ziplineUrl || i.url
						return (ce(!!i.ziplineUrl), L(a), a)
					}
					return (w(i.error || `Failed to generate quote`), null)
				} catch (e) {
					return (
						console.error(`[Quote] Error generating quote:`, e),
						w(`Error generating quote`),
						null
					)
				} finally {
					B(!1)
				}
			}
		return (
			valenced.react.React.useEffect(() => {
				var e = setTimeout(() => {
					W()
				}, 350)
				return () => clearTimeout(e)
			}, [r, a, s, l, d, x, C, T]),
			/*#__PURE__*/ (0, t.jsxs)(p, {
				children: [
					/*#__PURE__*/ (0, t.jsx)(m, {
						title: `Make it a Quote`,
						subtitle: e.replyAuthor
							? `Replying to @${e.replyAuthor}`
							: R
								? `Quote Card (Hosted on Zipline)`
								: `Customize your quote card`,
						trailing: /*#__PURE__*/ (0, t.jsx)(h, {
							onPress: () => S(G),
						}),
					}),
					/*#__PURE__*/ (0, t.jsxs)(ee, {
						style: { paddingHorizontal: 16 },
						children: [
							z && !I
								? /*#__PURE__*/ (0, t.jsx)(b, {
										style: {
											height: 180,
											alignItems: `center`,
											justifyContent: `center`,
										},
										children: /*#__PURE__*/ (0, t.jsx)(ne, {
											size: `large`,
											color: `#5865F2`,
										}),
									})
								: I
									? /*#__PURE__*/ (0, t.jsxs)(b, {
											style: { marginVertical: 8, alignItems: `center` },
											children: [
												/*#__PURE__*/ (0, t.jsx)(te, {
													source: { uri: I },
													style: {
														width: `100%`,
														height: 180,
														borderRadius: 8,
														resizeMode: `contain`,
														backgroundColor: `#1e1f22`,
													},
												}),
												z &&
													/*#__PURE__*/ (0, t.jsx)(b, {
														style: { position: `absolute`, top: 12, right: 12 },
														children: /*#__PURE__*/ (0, t.jsx)(ne, {
															size: `small`,
															color: `#5865F2`,
														}),
													}),
											],
										})
									: null,
							/*#__PURE__*/ (0, t.jsxs)(g, {
								title: `Quote Style`,
								children: [
									/*#__PURE__*/ (0, t.jsx)(_, {
										label: `Colored Avatar / Profile`,
										subLabel: `Render user avatar in full color instead of black & white`,
										value: a,
										onValueChange: o,
									}),
									/*#__PURE__*/ (0, t.jsx)(_, {
										label: `Bold Text`,
										subLabel: `Format quote text in bold`,
										value: s,
										onValueChange: c,
									}),
									/*#__PURE__*/ (0, t.jsx)(_, {
										label: `Watermark`,
										subLabel: `Show watermark text in bottom right`,
										value: C,
										onValueChange: ie,
									}),
									C &&
										/*#__PURE__*/ (0, t.jsx)(y, {
											label: `Watermark Text`,
											value: T,
											onChange: E,
											onChangeText: E,
											placeholder: `Make It A Quote`,
										}),
									/*#__PURE__*/ (0, t.jsx)(_, {
										label: `Light Background`,
										subLabel: `Use light background theme`,
										value: r,
										onValueChange: i,
									}),
									/*#__PURE__*/ (0, t.jsx)(_, {
										label: `Flip Layout`,
										subLabel: `Swap avatar and text positions`,
										value: l,
										onValueChange: u,
									}),
									/*#__PURE__*/ (0, t.jsx)(_, {
										label: `Modern Layout`,
										subLabel: `Use redesigned quote card structure`,
										value: d,
										onValueChange: f,
									}),
									/*#__PURE__*/ (0, t.jsx)(_, {
										label: `Single-frame GIF`,
										subLabel: `Generate as GIF image`,
										value: x,
										onValueChange: re,
									}),
								],
							}),
							/*#__PURE__*/ (0, t.jsxs)(g, {
								title: `Customize Content`,
								children: [
									!!e.attachmentUrl &&
										/*#__PURE__*/ (0, t.jsx)(_, {
											label: `Use Held Image as Avatar`,
											subLabel: `Feature the attached image on the quote card instead of user avatar`,
											value: P === e.attachmentUrl,
											onValueChange: t => {
												F(t ? e.attachmentUrl : e.avatarUrl)
											},
										}),
									/*#__PURE__*/ (0, t.jsx)(_, {
										label: `Custom Quote Mode`,
										subLabel: `Edit text, author name, or avatar`,
										value: D,
										onValueChange: O,
									}),
									D &&
										/*#__PURE__*/ (0, t.jsx)(y, {
											label: `Quote Text`,
											value: k,
											onChange: se,
											onChangeText: se,
											multiline: !0,
										}),
									D &&
										/*#__PURE__*/ (0, t.jsx)(y, {
											label: `Display Name`,
											value: A,
											onChange: j,
											onChangeText: j,
										}),
									D &&
										/*#__PURE__*/ (0, t.jsx)(y, {
											label: `Username / Handle (@)`,
											value: M,
											onChange: N,
											onChangeText: N,
										}),
									D &&
										/*#__PURE__*/ (0, t.jsx)(y, {
											label: `Avatar URL`,
											value: P,
											onChange: F,
											onChangeText: F,
										}),
									D &&
										/*#__PURE__*/ (0, t.jsx)(b, {
											style: { marginHorizontal: 16, marginVertical: 8 },
											children: /*#__PURE__*/ (0, t.jsx)(v, {
												text: `Update Preview`,
												variant: `secondary`,
												size: `sm`,
												onPress: () => W(),
											}),
										}),
								],
							}),
							/*#__PURE__*/ (0, t.jsxs)(b, {
								spacing: 10,
								style: { marginVertical: 18 },
								children: [
									/*#__PURE__*/ (0, t.jsx)(v, {
										text: `Refresh Preview`,
										variant: `secondary`,
										size: `md`,
										loading: z,
										onPress: () => W(),
									}),
									/*#__PURE__*/ (0, t.jsx)(v, {
										text: `Send to Channel`,
										variant: `primary`,
										size: `md`,
										loading: V,
										disabled: z,
										onPress: async () => {
											U(!0)
											var t = I || (await W())
											t && oe(e.channelId, t) && S(G), U(!1)
										},
									}),
									/*#__PURE__*/ (0, t.jsx)(v, {
										text: R ? `Copy Zipline Link` : `Copy Image URL`,
										variant: `secondary`,
										size: `md`,
										disabled: z,
										onPress: async () => {
											var e = I || (await W())
											e && (ae(e), S(G))
										},
									}),
								],
							}),
						],
					}),
				],
			})
		)
	}
	function ye() {
		var e = () => {
				var e
				try {
					typeof valenced < `u` && (e = valenced)
				} catch {}
				e ?? (e = globalThis.valenced)
				var t = e?.plugins?.clientUtils
				if (!t) {
					try {
						typeof __c_utils < `u` && (t = __c_utils)
					} catch {}
					t ?? (t = globalThis.__c_utils)
				}
				return t
			},
			t = () => {
				var t = e()
				if (!t?.registerCommand) return !1
				try {
					return (
						t.registerCommand(
							{
								name: `quote`,
								displayName: `quote`,
								description: `Make It A Quote - Turn any message into a quote card image`,
								options: [
									{
										type: 3,
										name: `message_id`,
										displayName: `message_id`,
										description: `Message ID to quote (defaults to the most recent message)`,
										required: !1,
									},
									{
										type: 3,
										name: `custom_text`,
										displayName: `custom_text`,
										description: `Custom text to quote instead of message content`,
										required: !1,
									},
								],
								execute: async (e, t) => {
									var n = t => {
											if (e) {
												if (e[t] !== void 0) return e[t]
												if (Array.isArray(e))
													return e.find(e => e?.name === t)?.value
											}
										},
										r = n(`message_id`),
										i = n(`custom_text`),
										a = t?.channelId || t?.channel?.id || k() || ``,
										o = u(`getMessages`, `getMessage`),
										s
									if (r) s = o?.getMessage?.(a, r)
									else {
										var c = o?.getMessages?.(a),
											l =
												c?.toArray?.() ||
												c?._array ||
												(Array.isArray(c) ? c : [])
										s = l[l.length - 1]
									}
									if (!s)
										return t.reply?.({
											ephemeral: !0,
											content: `❌ Could not find message to quote in current channel.`,
										})
									var d = O(s, a)
									i && (d.text = i)
									var f = U()
									if (f?.instantQuote)
										try {
											var p = f.defaultSettings ?? H.defaultSettings,
												m = me(d.targetUserId, d.hasSpoilers, !!i),
												h = _e({
													text: d.text || `...`,
													avatar: d.avatarUrl,
													username: d.username,
													display_name: d.displayName,
													color: !!p.color,
													watermark: p.watermark
														? p.watermarkText || `Make It A Quote`
														: ``,
													bold: !!p.bold,
													light: !!p.light,
													flip: !!p.flip,
													new: !!p.new,
													gif: !!p.gif,
												}),
												[g, _] = await Promise.all([m, h])
											if (!g.allowed)
												return t.reply?.({
													ephemeral: !0,
													content: `❌ ${g.reason || `This user has disallowed quotes of their messages.`}`,
												})
											if (_.success && _.url) {
												var v = _.ziplineUrl || _.url
												return (
													oe(d.channelId, v),
													t.reply?.({
														ephemeral: !0,
														content: `✅ Generated and sent quote to channel!`,
													})
												)
											}
											return t.reply?.({
												ephemeral: !0,
												content: `❌ ${_.error || `Failed to generate quote.`}`,
											})
										} catch (e) {
											return (
												console.error(
													`[Quote] Instant quote slash execution failed:`,
													e,
												),
												t.reply?.({
													ephemeral: !0,
													content: `❌ Error generating instant quote.`,
												})
											)
										}
									return (
										re(
											() =>
												valenced.react.React.createElement(ve, {
													initialInfo: d,
												}),
											G,
											{},
										),
										t.reply?.({
											ephemeral: !0,
											content: `💬 Opened Make It A Quote for message \`${s.id}\`.`,
										})
									)
								},
							},
							{
								id: `rosie.quote`,
								name: `Make It A Quote`,
								description: `Generate beautiful quote card images directly from messages`,
								icon: `QuoteIcon`,
							},
						),
						!0
					)
				} catch (e) {
					return (
						console.warn(`[Quote] Failed to register slash command:`, e), !1
					)
				}
			}
		if (!t()) {
			var n = setInterval(() => {
				t() && clearInterval(n)
			}, 1e3)
			return () => {
				clearInterval(n), e()?.unregisterCommand?.(`quote`)
			}
		}
		return () => {
			e()?.unregisterCommand?.(`quote`)
		}
	}
	var be = /* @__PURE__ */ new Set([0, 19, 20, 23, 26, 41, 45, 47, 68])
	function xe(e) {
		return !e?.state || e.state === `SENT`
	}
	function K() {
		try {
			if (typeof valenced < `u`) return valenced
		} catch {}
		return globalThis.valenced
	}
	function Se() {
		var e = K()
		return (
			e?.discord?.design?.Design?.ActionSheetRow ||
			e?.modules?.finders?.lookupModule?.(
				e.modules.finders.filters.withProps(`ActionSheetRow`),
			)?.[0]?.ActionSheetRow
		)
	}
	function Ce() {
		var e = K()
		return (
			e?.assets?.getAssetIdByName?.(`QuoteIcon`) ??
			e?.assets?.getAssetIdByName?.(`ic_chat_bubble_32px`) ??
			399
		)
	}
	var q = null
	function we(e) {
		q || (q = { channelId: k() }),
			e.message && (q.message = e.message),
			e.user && (q.user = e.user),
			e.attachment && (q.attachment = e.attachment)
		var t = k()
		q.channelId = t || e.channelId || q.channelId
	}
	function J() {
		var e = k()
		return { ...(q || {}), channelId: e || q?.channelId || `` }
	}
	async function Te(e) {
		try {
			S()
		} catch {}
		try {
			var t = e ? e() : J(),
				n = k() || t.channelId || t.message?.channel_id || ``,
				r
			if (t.message) r = O(t.message, n, t.attachment)
			else if (t.user) r = se(t.user, n)
			else {
				var i = K(),
					a =
						i?.everest?.getMessageStore?.() ||
						i?.modules?.finders?.lookupModule?.(
							i?.modules?.finders?.filters?.withProps?.(`getMessages`),
						)?.[0]
				if (n && a?.getMessages) {
					var o = a.getMessages(n),
						s = o?.toArray
							? o.toArray()
							: o?._array || (Array.isArray(o) ? o : [])
					s.length > 0 && (r = O(s[s.length - 1], n, t.attachment))
				}
				if (!r) {
					w(`No message or user found to quote`)
					return
				}
			}
			var c = U().defaultSettings ?? H.defaultSettings,
				l = async e => {
					w({ content: `Generating quote...`, variant: `info` })
					var t = me(r.targetUserId, r.hasSpoilers, !1),
						i = _e({
							text: r.text || `...`,
							avatar: r.avatarUrl,
							username: r.username,
							display_name: r.displayName,
							color: !!c.color,
							watermark: c.watermark
								? c.watermarkText || `Make It A Quote`
								: ``,
							bold: !!c.bold,
							light: !!c.light,
							flip: !!c.flip,
							new: !!c.new,
							gif: !!c.gif,
						}),
						[a, o] = await Promise.all([t, i])
					if (!a.allowed)
						w({
							content:
								a.reason ||
								`This user has disallowed quotes of their messages.`,
							variant: `critical`,
						})
					else if (o.success && o.url) {
						var s = o.ziplineUrl || o.url
						e === `send`
							? (oe(n, s), w({ content: `Quote sent!`, variant: `success` }))
							: ae(s)
					} else
						w({
							content: o.error || `Failed to generate quote`,
							variant: `critical`,
						})
				}
			try {
				await I()
			} catch {}
			if (!V().autoSend && r) {
				re(() => valenced.react.React.createElement(ve, { initialInfo: r }), G)
				return
			}
			await l(`send`)
		} catch (e) {
			console.error(`[Quote] Auto-send quote failed:`, e),
				w({ content: `Failed to create quote`, variant: `critical` })
		}
	}
	function Ee(e) {
		var t = Se()
		if (!t) return null
		var n = Ce(),
			r =
				t.Icon && n
					? valenced.react.React.createElement(t.Icon, { source: n })
					: void 0
		return valenced.react.React.createElement(t, {
			key: `make-it-a-quote`,
			label: `Make it a Quote`,
			icon: r,
			onPress: () => Te(e),
		})
	}
	function Y(e, t) {
		if (!Array.isArray(e) || e.length === 0) return !1
		if (
			e.some(
				e =>
					e?.key === `make-it-a-quote` ||
					e?.key === `make-it-a-quote-group` ||
					(Array.isArray(e?.props?.children) &&
						e.props.children.some(
							e =>
								e?.key === `make-it-a-quote` ||
								e?.key === `make-it-a-quote-group`,
						)),
			)
		)
			return !0
		var n = Ee(t)
		if (!n) return !1
		for (var r of e)
			if (Array.isArray(r?.props?.children))
				return (r.props.children.push(n), !0)
		if (
			e.some(
				e =>
					typeof e?.props?.label == `string` ||
					typeof e?.props?.onPress == `function`,
			)
		)
			return (e.push(n), !0)
		var i = Se()?.Group
		return i
			? (e.push(
					valenced.react.React.createElement(
						i,
						{ key: `make-it-a-quote-group` },
						n,
					),
				),
				!0)
			: !1
	}
	function De(e, t = 0) {
		if (!e || t > 5) return null
		if (Array.isArray(e)) {
			for (var n = 0; n < e.length; n++) {
				var r = De(e[n], t + 1)
				if (r) return r
			}
			return null
		}
		return e.props?.children
			? Array.isArray(e.props.children) &&
				e.props.children.some(
					e =>
						e?.type?.name === `ActionSheetRow` ||
						e?.type?.displayName === `ActionSheetRow` ||
						(typeof e?.props?.label == `string` &&
							(typeof e?.props?.onPress == `function` ||
								typeof e?.props?.action == `function`)),
				)
				? e.props.children
				: De(e.props.children, t + 1)
			: null
	}
	function Oe() {
		var e = [],
			t = K(),
			n = t?.patcher,
			r = x()
		try {
			var i = t?.tralwdwdd?.ActionSheetPatcher
			if (typeof i?.registerActionSheetPatch == `function`)
				for (var a of [
					`MessageLongPressActionSheet`,
					`UserActionSheet`,
					`UserProfileSheet`,
					`UserProfileModalActionSheet`,
					`MediaViewerActionSheet`,
					`MediaActionSheet`,
					`MediaLongPressActionSheet`,
					`AttachmentActionSheet`,
					`ImageActionSheet`,
				]) {
					var o = i.registerActionSheetPatch(a, (e, t) => {
						try {
							if (t?.guild || t?.role || t?.roles || t?.permissions) return
							var n =
									t?.message ||
									t?.channelMessage ||
									t?.targetMessage ||
									t?.item?.message ||
									t?.attachment?.message,
								r = t?.user || t?.userId || t?.member,
								i = t?.item || t?.attachment || t?.media
							if (
								(we({
									message: n,
									user: r,
									attachment: i,
									channelId:
										k() || t?.channel?.id || t?.channelId || n?.channel_id,
								}),
								n)
							) {
								if (!xe(n) || (n.type != null && !be.has(n.type))) return
								Y(e, J)
							} else (r || i) && Y(e, J)
						} catch (e) {
							console.error(`[Quote] tralwdwdd patch error:`, e)
						}
					})
					typeof o == `function` && e.push(o)
				}
		} catch (e) {
			console.warn(`[Quote] tralwdwdd integration skipped:`, e)
		}
		if (r?.openLazy && n?.before) {
			var s = n.before(r, `openLazy`, r => {
				try {
					var i = r?.[0],
						a = r?.[1],
						o = r?.[2]
					if (!i?.then) return r
					var s = String(a || ``)
					if (
						/channel|forum|guild-action-sheet-leave|admin|manage|moderat|kick|ban|timeout|mute|deafen|role|permission|guild-settings|channel-settings|audit|safety|report|picker|select/i.test(
							s,
						) ||
						o?.guild ||
						o?.roles ||
						o?.role ||
						o?.permissions ||
						(o?.guildId && !o?.message && !o?.attachment) ||
						(/UserProfile(Modal|Sheet)?\d*$/i.test(s) &&
							!/overflow|action|context|menu/i.test(s))
					)
						return r
					var c =
							o?.message ||
							o?.channelMessage ||
							o?.targetMessage ||
							o?.item?.message ||
							o?.attachment?.message,
						l = o?.user || o?.userId || o?.member,
						u = s.match(/(?:UserProfile|UserActionSheet)(\d+)/i)?.[1]
					!l && u && (l = u)
					var d = o?.item || o?.attachment || o?.media,
						f = k() || o?.channel?.id || o?.channelId || c?.channel_id
					q = {
						message: c || void 0,
						user: l || void 0,
						attachment: d || void 0,
						channelId: f,
					}
					var p = !!c || !!d || /message|media|attachment|image/i.test(s),
						m = !!l || /user|profile|overflow/i.test(s)
					if (!p && !m) return r
					r[0] = i.then(r => {
						if (!r) return r
						var i = typeof r.default == `object` && r.default !== null,
							a = i ? r.default : r,
							o = i ? `type` : `default`
						if (typeof a[o] != `function` || r.__quotePatched) return r
						if (((r.__quotePatched = !0), n?.before)) {
							var s = n.before(a, o, e => {
								try {
									var t = e?.[0]
									if (t) {
										var n =
											t.message ||
											t.channelMessage ||
											t.targetMessage ||
											t.item?.message ||
											t.attachment?.message
										we({
											message: n,
											user: t.user || t.userId || t.member || t.author,
											attachment: t.item || t.attachment || t.media,
											channelId:
												k() || t.channel?.id || t.channelId || n?.channel_id,
										})
									}
								} catch (e) {
									console.error(`[Quote] sheet render before hook error:`, e)
								}
								return e
							})
							e.push(s)
						}
						var c = n.after(a, o, e => {
							if (!e) return e
							try {
								var n =
										e?.props?.user ||
										e?.props?.userId ||
										e?.props?.member ||
										e?.props?.author,
									r = e?.props?.message || e?.props?.channelMessage,
									i = e?.props?.item || e?.props?.attachment
								;(r || n || i) &&
									we({ message: r, user: n, attachment: i, channelId: k() })
								var a = e?.props?.options || e?.props?.content?.props?.options
								if (Array.isArray(a))
									return (
										a.some(e => e?.label === `Make it a Quote`) ||
											a.push({
												label: `Make it a Quote`,
												onPress: () => Te(J),
											}),
										e
									)
								var o = e?.props?.items || e?.props?.children?.props?.items
								if (Array.isArray(o)) {
									var s = Array.isArray(o[0]) ? o[0] : o
									return (
										s.some(e => e?.label === `Make it a Quote`) ||
											s.push({
												label: `Make it a Quote`,
												action: () => Te(J),
											}),
										e
									)
								}
								var c = t?.utils?.tree?.findInTree,
									l = c?.(
										e,
										e =>
											Array.isArray(e) &&
											e.length > 0 &&
											(e[0]?.type?.name === `ActionSheetRowGroup` ||
												e.some(
													e =>
														typeof e?.props?.label == `string` ||
														typeof e?.props?.onPress == `function`,
												)),
									)
								if (Array.isArray(l)) return (Y(l, J), e)
								var u = De(e)
								if (u && Array.isArray(u)) return (Y(u, J), e)
								var d = e => {
										var t = e?.type,
											n =
												t?.name ||
												t?.displayName ||
												t?.type?.name ||
												t?.type?.displayName ||
												``
										return /ActionSheetRowGroup$/.test(n)
									},
									f = c?.(e, e => {
										var t = e?.props?.children
										return t ? (Array.isArray(t) ? t.some(d) : d(t)) : !1
									})
								if (f) {
									var p = Ee(J)
									if (p) {
										var m = Se()?.Group,
											h = m
												? t.react.React.createElement(
														m,
														{ key: `make-it-a-quote-group` },
														p,
													)
												: p,
											g = f.props.children
										Array.isArray(g) ? g.push(h) : (f.props.children = [g, h])
									}
								}
							} catch (e) {
								console.error(`[Quote] Error injecting quote row:`, e)
							}
							return e
						})
						return (e.push(c), r)
					})
				} catch (e) {
					console.error(`[Quote] openLazy hook error:`, e)
				}
				return r
			})
			e.push(s)
		}
		return () => {
			for (var t of e)
				try {
					t()
				} catch {}
			e.length = 0
		}
	}
	function ke(e = 16) {
		try {
			var t =
				valenced.externals.ReactNativeSafeAreaContext?.useSafeAreaInsets?.()
			if (typeof t?.bottom == `number`) return t.bottom + e
		} catch {}
		return e
	}
	var Ae = 20,
		je,
		Me = [],
		Ne = /* @__PURE__ */ new Set()
	function Pe(e, t) {
		var n = Ie(e, t),
			r = n instanceof Error ? n.message : String(n)
		Ne.has(r) || (Ne.add(r), je ? Fe(n) : Me.length < Ae && Me.push(n))
	}
	function Fe(e) {
		try {
			je?.reportError(e)
		} catch {}
	}
	function Ie(e, t) {
		if (t === void 0) return Error(e)
		if (!e) return t
		var n = t instanceof Error ? t.message : String(t),
			r = /* @__PURE__ */ Error(`${e} ${n}`)
		if (t instanceof Error && typeof t.stack == `string`) {
			var i = t.stack
				.split(`
`)
				.slice(1)
				.join(`
`)
			i && (r.stack = `${r.name}: ${r.message}\n${i}`)
		}
		return r
	}
	function X() {
		try {
			if (typeof valenced < `u`) return valenced
		} catch {}
		try {
			if (typeof revenge < `u`) return revenge
		} catch {}
		return globalThis.valenced ?? globalThis.revenge
	}
	var Z,
		Q = `changelogSeenVersion`,
		Le = 3,
		Re = e => `${e}.changelog`
	function ze(e) {
		return typeof e == `string`
			? e
			: e && Array.isArray(e.nums)
				? e.nums.join(`.`) + (e.label ? `-${e.label}` : ``)
				: String(e ?? ``)
	}
	function Be(e) {
		var [t, n] = String(e).split(`-`, 2)
		return {
			nums: t.split(`.`).map(e => Number.parseInt(e, 10) || 0),
			pre: n,
		}
	}
	function $(e, t) {
		for (
			var n = Be(e), r = Be(t), i = 0;
			i < Math.max(n.nums.length, r.nums.length);
			i++
		) {
			var a = (n.nums[i] ?? 0) - (r.nums[i] ?? 0)
			if (a) return a
		}
		return n.pre === r.pre
			? 0
			: n.pre === void 0
				? 1
				: r.pre === void 0
					? -1
					: n.pre.localeCompare(r.pre, void 0, { numeric: !0 })
	}
	function Ve(e, t, n = {}) {
		var r = e?.plugin?.manifest ?? {},
			i = {
				id: r.id,
				name: r.name ?? r.id,
				current: ze(r.version),
				entries: [...t].sort((e, t) => $(t.version, e.version)),
				storage: e?.jsonStorage,
				latestOnly: n.latestOnly,
			}
		Z = i
		var a = qe(i)
		return (
			He(i).catch(e => Pe(`[${i.name}] changelog check failed:`, e)),
			() => {
				Z === i && (Z = void 0), a()
			}
		)
	}
	async function He(e) {
		if (e.storage) {
			var t = await e.storage.get(),
				n = t?.[Q] ? ze(t[Q]) : void 0
			if (n !== e.current) {
				if (!n || $(e.current, n) < 0) await e.storage.set({ [Q]: e.current })
				else {
					var r = e.entries.filter(
						t => $(t.version, n) > 0 && $(t.version, e.current) <= 0,
					)
					r.length &&
						((e.pending = e.latestOnly ? r.slice(0, 1) : r),
						Ge(e, e.pending, () => {
							try {
								;(
									X()?.discord?.modules?.mainTabsV2?.RootNavigationRef?.getRootNavigationRef?.() ??
									globalThis?.valenced?.discord?.modules?.mainTabsV2?.RootNavigationRef?.getRootNavigationRef?.()
								)?.navigate?.(Re(e.id))
							} catch {}
						})),
						await e.storage.set({ [Q]: e.current })
				}
			}
		}
	}
	function Ue({ changes: e }) {
		var n = X(),
			r =
				(
					n?.react?.ReactNative ??
					globalThis.ReactNative ??
					valenced.react.ReactNative
				).View ?? `View`,
			i =
				(n?.discord?.design?.Design ?? valenced.discord.design.Design ?? {})
					.Text ?? `Text`
		return /*#__PURE__*/ (0, t.jsx)(r, {
			style: { gap: 4 },
			children: e.map((e, n) =>
				(0, t.jsxs)(
					r,
					{
						style: { flexDirection: `row` },
						children: [
							/*#__PURE__*/ (0, t.jsx)(i, {
								variant: `text-sm/normal`,
								color: `text-muted`,
								style: { width: 14 },
								children: `•`,
							}),
							/*#__PURE__*/ (0, t.jsx)(i, {
								variant: `text-sm/normal`,
								color: `text-muted`,
								style: { flex: 1 },
								children: e,
							}),
						],
					},
					n,
				),
			),
		})
	}
	function We(e) {
		return e.title ? `${e.version} · ${e.title}` : e.version
	}
	function Ge(e, n, r) {
		var i = X(),
			a =
				i?.react?.ReactNative ??
				globalThis.ReactNative ??
				valenced.react.ReactNative,
			o = a.ScrollView ?? `ScrollView`,
			s = a.View ?? `View`,
			c = a.Dimensions ?? {
				get: () => ({ height: 800 }),
			},
			{
				AlertModal: l = s,
				AlertActionButton: u = s,
				Text: d = `Text`,
			} = i?.discord?.design?.Design ?? valenced.discord.design.Design ?? {},
			f =
				i?.discord?.actions?.AlertActionCreators ??
				valenced.discord.actions.AlertActionCreators
		if (f?.openAlert) {
			var p = `rosie-whats-new-${e.id}`,
				m = () => f.dismissAlert(p),
				h = n.slice(0, Le),
				g = n.length - h.length,
				_ = /*#__PURE__*/ (0, t.jsx)(o, {
					style: { maxHeight: Math.round(c.get(`window`).height * 0.5) },
					nestedScrollEnabled: !0,
					children: /*#__PURE__*/ (0, t.jsxs)(s, {
						style: { gap: 12 },
						children: [
							h.map(e =>
								(0, t.jsxs)(
									s,
									{
										style: { gap: 4 },
										children: [
											/*#__PURE__*/ (0, t.jsx)(d, {
												variant: `text-sm/semibold`,
												color: `text-default`,
												children: We(e),
											}),
											/*#__PURE__*/ (0, t.jsx)(Ue, { changes: e.changes }),
										],
									},
									e.version,
								),
							),
							g > 0
								? /*#__PURE__*/ (0, t.jsxs)(d, {
										variant: `text-sm/normal`,
										color: `text-muted`,
										children: [
											`And `,
											g,
											` more version`,
											g === 1 ? `` : `s`,
											` in the full changelog.`,
										],
									})
								: null,
						],
					}),
				})
			try {
				f.openAlert(
					p,
					/*#__PURE__*/ (0, t.jsx)(l, {
						title: `What's new in ${e.name} ${e.current}`,
						extraContent: _,
						actions: /*#__PURE__*/ (0, t.jsxs)(t.Fragment, {
							children: [
								/*#__PURE__*/ (0, t.jsx)(u, {
									text: `Full changelog`,
									variant: `primary`,
									onPress: () => {
										m(), r()
									},
								}),
								/*#__PURE__*/ (0, t.jsx)(u, {
									text: `Close`,
									variant: `secondary`,
									onPress: m,
								}),
							],
						}),
					}),
				)
			} catch (t) {
				Pe(`[${e.name}] couldn't show what's new:`, t)
			}
		}
	}
	function Ke() {
		var e = valenced.discord.modules.settings
		typeof e.refreshSettings == `function`
			? e.refreshSettings()
			: (e.refreshSettingsNavigator?.(), e.refreshSettingsOverviewScreen?.())
	}
	function qe(e) {
		var { registerSettingsItem: t, onSettingsModulesLoaded: n } =
				valenced.discord.modules.settings,
			r = Re(e.id),
			i,
			a = n(() => {
				;(i = t(r, {
					parent: null,
					type: `route`,
					useTitle: () => `Changelog`,
					screen: {
						route: r,
						getComponent: () => Je,
					},
				})),
					Ke()
			})
		return () => {
			a(), i?.(), (i = void 0), Ke()
		}
	}
	function Je() {
		var e = X(),
			n =
				e?.react?.ReactNative ??
				globalThis.ReactNative ??
				valenced.react.ReactNative,
			r = n.ScrollView ?? `ScrollView`,
			i = n.View ?? `View`,
			{
				Stack: a = i,
				Text: o = `Text`,
				TableRowGroup: s = i,
				TableRow: c = i,
			} = e?.discord?.design?.Design ?? valenced.discord.design.Design ?? {},
			l = valenced.components.Page ?? i,
			u = ke(),
			d = Z
		return d
			? /*#__PURE__*/ (0, t.jsx)(l, {
					children: /*#__PURE__*/ (0, t.jsx)(r, {
						contentContainerStyle: { paddingBottom: u },
						children: /*#__PURE__*/ (0, t.jsxs)(a, {
							spacing: 24,
							children: [
								/*#__PURE__*/ (0, t.jsxs)(o, {
									color: `text-muted`,
									variant: `text-sm/normal`,
									children: [
										`Every version of `,
										d.name,
										`, newest first. You have `,
										d.current,
										`.`,
									],
								}),
								d.entries.map(e => {
									var n = e.version === d.current ? ` · installed` : ``
									return /*#__PURE__*/ (0, t.jsx)(
										s,
										{
											title: `${e.version}${n}${e.date ? ` · ${e.date}` : ``}`,
											children: /*#__PURE__*/ (0, t.jsx)(c, {
												label: e.title ?? `Version ${e.version}`,
												subLabel: /*#__PURE__*/ (0, t.jsx)(i, {
													style: { marginTop: 6 },
													children: /*#__PURE__*/ (0, t.jsx)(Ue, {
														changes: e.changes,
													}),
												}),
											}),
										},
										e.version,
									)
								}),
							],
						}),
					}),
				})
			: null
	}
	var Ye = [
		{
			version: `0.0.0.1`,
			date: `2026-10-18`,
			title: `Alpha Release`,
			changes: [
				`Generate beautiful quote card images directly from messages with full customization, slash commands, privacy controls, and uploader integration.`,
			],
		},
	]
	function Xe({ api: { jsonStorage: e, plugin: n } }) {
		F(e),
			e.use?.(),
			valenced.react.React.useEffect(() => {
				I().catch(e => n.reportError(e))
			}, [n])
		var r = B()
		return /*#__PURE__*/ (0, t.jsx)(ee, {
			style: { flex: 1 },
			contentContainerStyle: { paddingBottom: 38 },
			children: /*#__PURE__*/ (0, t.jsxs)(
				valenced.discord.design.Design.Stack,
				{
					style: { paddingVertical: 24, paddingHorizontal: 12 },
					spacing: 24,
					children: [
						/*#__PURE__*/ (0, t.jsx)(
							valenced.discord.design.Design.TableRowGroup,
							{
								title: `Workflow`,
								children: /*#__PURE__*/ (0, t.jsx)(
									valenced.discord.design.Design.TableSwitchRow,
									{
										label: `Auto send`,
										subLabel: `Automatically send quotes directly to the channel without opening the modal`,
										value: !!r.autoSend,
										onValueChange: e => r.updateSettings({ autoSend: e }),
									},
								),
							},
						),
						/*#__PURE__*/ (0, t.jsxs)(
							valenced.discord.design.Design.TableRowGroup,
							{
								title: `Quote Content`,
								children: [
									/*#__PURE__*/ (0, t.jsx)(
										valenced.discord.design.Design.TableSwitchRow,
										{
											label: `Quotation marks`,
											subLabel: `Add " on both sides of the quote text`,
											value: !!r.quotationMarks,
											onValueChange: e =>
												r.updateSettings({ quotationMarks: e }),
										},
									),
									/*#__PURE__*/ (0, t.jsx)(
										valenced.discord.design.Design.TableSwitchRow,
										{
											label: `Allow media`,
											subLabel: `Include images and GIFs in quotes (animated media exports as GIF)`,
											value: !!r.allowMedia,
											onValueChange: e => r.updateSettings({ allowMedia: e }),
										},
									),
									/*#__PURE__*/ (0, t.jsx)(
										valenced.discord.design.Design.TableSwitchRow,
										{
											label: `Allow replies`,
											subLabel: `Render referenced messages when quoting replies`,
											value: !!r.allowReplies,
											onValueChange: e => r.updateSettings({ allowReplies: e }),
										},
									),
								],
							},
						),
						/*#__PURE__*/ (0, t.jsxs)(
							valenced.discord.design.Design.TableRowGroup,
							{
								title: `Appearance & Rendering`,
								children: [
									/*#__PURE__*/ (0, t.jsx)(
										valenced.discord.design.Design.TableSwitchRow,
										{
											label: `Grayscale`,
											subLabel: `Render user avatars in black and white`,
											value: !!r.grayscale,
											onValueChange: e => r.updateSettings({ grayscale: e }),
										},
									),
									/*#__PURE__*/ (0, t.jsx)(
										valenced.discord.design.Design.TableSwitchRow,
										{
											label: `Show Watermark`,
											subLabel: `Draw watermark attribution in the corner`,
											value: !!r.showWatermark,
											onValueChange: e =>
												r.updateSettings({ showWatermark: e }),
										},
									),
									r.showWatermark
										? /*#__PURE__*/ (0, t.jsx)(
												valenced.discord.design.Design.TextInput,
												{
													label: `Watermark Text`,
													placeholder: A,
													size: `md`,
													maxLength: 32,
													value: String(r.watermark ?? ``),
													onChange: e => r.updateSettings({ watermark: e }),
												},
											)
										: null,
								],
							},
						),
						/*#__PURE__*/ (0, t.jsxs)(
							valenced.discord.design.Design.TableRowGroup,
							{
								title: `Typography & Style`,
								children: [
									/*#__PURE__*/ (0, t.jsx)(
										valenced.discord.design.Design.TextInput,
										{
											label: `Quote Font`,
											description: `Google Font name (e.g. M PLUS Rounded 1c, Roboto, Inter, Playfair Display)`,
											placeholder: `M PLUS Rounded 1c`,
											size: `md`,
											value: String(r.quoteFont ?? `M PLUS Rounded 1c`),
											onChange: e =>
												r.updateSettings({
													quoteFont: e.trim() || `M PLUS Rounded 1c`,
												}),
										},
									),
									/*#__PURE__*/ (0, t.jsx)(
										valenced.discord.design.Design.TextInput,
										{
											label: `Author Color Override`,
											description: `Hex color code (e.g. #f2f3f5 or default to keep role color)`,
											placeholder: `default`,
											size: `md`,
											value: String(r.color ?? `default`),
											onChange: e =>
												r.updateSettings({
													color: e.trim() || `default`,
												}),
										},
									),
								],
							},
						),
					],
				},
			),
		})
	}
	return (
		(e.default = plugin({
			jsonStorage: { load: !0, default: j },
			start(e) {
				try {
					e.cleanup(Ve(e, Ye))
				} catch {}
				if (e.plugin.startedLate)
					try {
						e.plugin.requireReload()
					} catch {}
				e.logger?.info?.(`[Quote] Starting Make It A Quote...`),
					e.jsonStorage && (F(e.jsonStorage), I()),
					R(!0),
					e.cleanup(() => {
						R(!1), S(G)
					})
				var t
				try {
					typeof valenced < `u` && (t = valenced)
				} catch {}
				t ?? (t = globalThis.valenced)
				var n
				try {
					typeof __everest < `u` && (n = __everest)
				} catch {}
				n ??
					(n =
						e.plugin?.api?.unscoped?.everest ??
						globalThis.__everest ??
						t?.everest),
					n?.setActivePlugin?.(e.plugin.manifest.id),
					n?.registerPlugin?.({
						id: e.plugin.manifest.id,
						name: e.plugin.manifest.name,
						icon: e.plugin.manifest.icon,
						author: e.plugin.manifest.author,
						description: e.plugin.manifest.description,
						version: e.plugin.manifest.version,
						getStatus: () => e.plugin.status,
						getErrors: () => e.plugin.errors,
					})
				var r = Oe()
				e.cleanup(r)
				var i = ye()
				e.cleanup(i), e.logger?.info?.(`[Quote] Started cleanly.`)
			},
			stop(e) {
				try {
					;(e?.plugin ?? e)?.requireReload?.()
				} catch {}
			},
			SettingsComponent: Xe,
		})),
		e
	)
})(bundleExports, valenced.react.ReactJSXRuntime)

export default bundleExports.default
