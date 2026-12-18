import {
	DefaultSettings,
	makeCustomPlatform,
	mergeSettings,
	parseSourceHost,
	rewriteContent,
} from './shared'
import type { Settings } from './shared'

const settings: Settings = { ...DefaultSettings }

function check(name: string, actual: string, expected: string): void {
	if (actual !== expected)
		throw new Error(`${name}:\n  got  ${actual}\n  want ${expected}`)
}

check(
	'vxtwitter drops query',
	rewriteContent(
		'<https://vxtwitter.com/2_min_utes/status/2124791408368525640?a=9jjE5SBkDo23Aca9RE8&s=20>',
		settings,
	),
	'<https://vxtwitter.com/2_min_utes/status/2124791408368525640>',
)

check(
	'twitter rewrites and drops query',
	rewriteContent('https://twitter.com/user/status/1?s=20', settings),
	'https://fxtwitter.com/user/status/1',
)

check(
	'x drops query',
	rewriteContent('https://x.com/user/status/2?t=abc', settings),
	'https://fixupx.com/user/status/2',
)

check(
	'instagram uses the new default',
	rewriteContent('https://instagram.com/p/abc', settings),
	'https://oginstagram.com/p/abc',
)

check(
	'deviantart art link rewrites',
	rewriteContent(
		'https://www.deviantart.com/heartgear/art/Systems-of-Entertainment-217521485',
		settings,
	),
	'https://fixdeviantart.com/heartgear/art/Systems-of-Entertainment-217521485',
)

check(
	'deviantart gallery link untouched',
	rewriteContent(
		'https://www.deviantart.com/heartgear/gallery/37981095/systems-of-entertainment',
		settings,
	),
	'https://www.deviantart.com/heartgear/gallery/37981095/systems-of-entertainment',
)

check(
	'saved retired instagram domain migrates',
	mergeSettings({
		...DefaultSettings,
		platforms: {
			...DefaultSettings.platforms,
			instagram: {
				...DefaultSettings.platforms.instagram,
				domain: 'ddinstagram.com',
			},
		},
	}).platforms.instagram.domain,
	'oginstagram.com',
)

check(
	'already fixed link keeps host, drops query',
	rewriteContent('https://fxtwitter.com/user/status/3?s=20', settings),
	'https://fxtwitter.com/user/status/3',
)

check(
	'trailing punctuation kept',
	rewriteContent('see https://twitter.com/user/status/4?s=20.', settings),
	'see https://fxtwitter.com/user/status/4.',
)

check(
	'other platforms keep their query',
	rewriteContent(
		'https://redditez.com/r/discordapps/comments/123/title/?utm_source=share',
		settings,
	),
	'https://redditez.com/r/discordapps/comments/123/title/?utm_source=share',
)

check(
	'disabled platform untouched',
	rewriteContent('https://twitter.com/user/status/5?s=20', {
		...settings,
		platforms: {
			...settings.platforms,
			twitter: { ...settings.platforms.twitter, enabled: false },
		},
	}),
	'https://twitter.com/user/status/5?s=20',
)

check(
	'plain text untouched',
	rewriteContent('no links here', settings),
	'no links here',
)

const customEntry = {
	id: 'example',
	label: 'Example',
	source: 'example.com',
	defaultDomain: 'fixexample.com',
	domain: 'fixexample.com',
	enabled: true,
}

check(
	'custom platform rewrites and keeps query',
	rewriteContent('https://example.com/post/1?x=1', {
		...settings,
		custom: [customEntry],
	}),
	'https://fixexample.com/post/1?x=1',
)

check(
	'custom platform rewrites subdomains',
	rewriteContent('https://www.example.com/post/2', {
		...settings,
		custom: [customEntry],
	}),
	'https://fixexample.com/post/2',
)

check(
	'custom platform untouched when disabled',
	rewriteContent('https://example.com/post/3', {
		...settings,
		custom: [{ ...customEntry, enabled: false }],
	}),
	'https://example.com/post/3',
)

check(
	'custom fixed link untouched',
	rewriteContent('https://fixexample.com/post/4', {
		...settings,
		custom: [customEntry],
	}),
	'https://fixexample.com/post/4',
)

check(
	'custom platform works without built-ins',
	rewriteContent('https://example.com/post/5', {
		...settings,
		enabled: true,
		platforms: Object.fromEntries(
			Object.entries(settings.platforms).map(([key, value]) => [
				key,
				{ ...value, enabled: false },
			]),
		) as Settings['platforms'],
		custom: [customEntry],
	}),
	'https://fixexample.com/post/5',
)

check(
	'mergeSettings keeps valid custom, drops invalid',
	[
		mergeSettings({ ...DefaultSettings, custom: [customEntry] }).custom.length,
		mergeSettings({
			...DefaultSettings,
			custom: [{ ...customEntry, source: 'localhost' }],
		}).custom.length,
	].join(','),
	'1,0',
)

check(
	'parseSourceHost takes host from URL, rejects bare word',
	[
		parseSourceHost('https://www.Example.com/foo') ?? 'none',
		parseSourceHost('example') ?? 'none',
	].join(','),
	'www.example.com,none',
)

check(
	'makeCustomPlatform validates fields',
	[
		makeCustomPlatform('id1', ' Example ', 'example.com', 'fixexample.com')
			?.source ?? 'none',
		makeCustomPlatform('id2', '', 'example.com', 'fixexample.com') ?? 'none',
	].join(','),
	'example.com,none',
)
