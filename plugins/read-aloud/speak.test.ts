import { cleanForSpeech } from './shared'

function check(name: string, actual: string, expected: string): void {
	if (actual !== expected)
		throw new Error(
			`${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`,
		)
}

check(
	'links become a word',
	cleanForSpeech('see https://example.com/x now'),
	'see link now',
)
check('markdown is dropped', cleanForSpeech('**bold** #tag'), 'bold tag')
check('whitespace collapses', cleanForSpeech('a\n\n  b'), 'a b')
check(
	'long text is cut',
	cleanForSpeech('x'.repeat(500)).length === 400 ? 'ok' : 'bad',
	'ok',
)
