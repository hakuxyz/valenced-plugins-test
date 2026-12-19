import {
	fileNameFromSource,
	fontExtension,
	fontFamiliesFromFiles,
} from './shared'

function check(name: string, actual: unknown, expected: unknown): void {
	const a = JSON.stringify(actual)
	const e = JSON.stringify(expected)
	if (a !== e) throw new Error(`${name}:\n  got  ${a}\n  want ${e}`)
}

check('ttf', fontExtension('https://x.test/font.ttf'), '.ttf')
check('otf', fontExtension('https://x.test/font.otf'), '.otf')
check('woff2 before woff', fontExtension('https://x.test/font.woff2'), '.woff2')
check('woff', fontExtension('https://x.test/font.woff'), '.woff')
check(
	'extension ignores query and hash',
	fontExtension('https://x.test/FONT.OTF?v=1#x'),
	'.otf',
)
check(
	'unknown extension falls back to ttf',
	fontExtension('https://x.test/font'),
	'.ttf',
)

check(
	'file name from path',
	fileNameFromSource('https://x.test/a/b/Lexend-Bold.ttf'),
	'Lexend-Bold.ttf',
)
check(
	'file name drops query',
	fileNameFromSource('https://x.test/Lexend.ttf?download=1'),
	'Lexend.ttf',
)
check(
	'file name from windows path',
	fileNameFromSource('C:\\fonts\\Inter.ttf'),
	'Inter.ttf',
)

check(
	'pack files group by family',
	fontFamiliesFromFiles({
		'ggsans-Bold': '/p/ggsans-Bold.ttf',
		'ggsans-BoldItalic': '/p/ggsans-BoldItalic.ttf',
	}),
	{
		'ggsans-Bold': [
			{ path: '/p/ggsans-Bold.ttf', weight: 700, italic: false },
			{ path: '/p/ggsans-BoldItalic.ttf', weight: 700, italic: true },
		],
	},
)

check(
	'unknown style defaults to 400',
	fontFamiliesFromFiles({ 'ggsans-Weird': '/p/x.ttf' }),
	{ 'ggsans-Weird': [{ path: '/p/x.ttf', weight: 400, italic: false }] },
)
