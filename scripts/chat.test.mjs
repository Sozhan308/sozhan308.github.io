import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { chunkMarkdown, plainText } from '../src/lib/chat-knowledge.ts';
import {
	buildMessages,
	buildSystemPrompt,
	catalogAnswer,
	noAnswer,
	rankChunks,
	sourcesOf,
	tokenize,
} from '../src/lib/chat-retrieval.ts';

describe('chatbot knowledge chunks', () => {
	test('plainText drops authoring notes, imports, tags and link syntax', () => {
		const text = plainText(
			'---\ntitle: x\n---\nimport A from "./a";\n{/* TODO: secret */}\n<!-- hidden -->\nSee [the repo](https://x.dev) for **details**.\n<Aside>kept</Aside>',
		);
		assert.equal(text, 'See the repo for details.\nkept');
	});

	test('chunkMarkdown splits by heading and keeps the section name in the title', () => {
		const chunks = chunkMarkdown({
			title: 'Project',
			url: '/projects/p/',
			body: 'Intro text.\n\n## How it works\n\nStep one.\n\n## Results\n\nIt is fast.',
		});
		assert.deepEqual(
			chunks.map((c) => [c.title, c.text]),
			[
				['Project', 'Intro text.'],
				['Project: How it works', 'Step one.'],
				['Project: Results', 'It is fast.'],
			],
		);
	});

	test('chunkMarkdown ignores # comments inside code fences and caps chunk size', () => {
		const code = '```bash\n# not a heading\nls\n```';
		const long = Array.from({ length: 40 }, (_, i) => `Sentence number ${i} is here.`).join(' ');
		const chunks = chunkMarkdown({ title: 'T', url: '/t/', body: `${code}\n\n${long}`, maxChars: 200 });
		assert.ok(chunks.every((c) => c.title === 'T'));
		assert.ok(chunks.every((c) => c.text.length <= 200));
		assert.ok(chunks.length > 1);
	});
});

describe('chatbot retrieval', () => {
	const chunks = [
		{ title: 'Battery Monitor', url: '/projects/battery-monitor/', text: 'A Python Windows service that suspends a laptop.' },
		{ title: 'Stock Screener', url: '/projects/my-stock-screener/', text: 'Screens stocks with pandas and yfinance.' },
		{ title: 'Experience', url: '/about/', text: 'Senior Engineer building agentic AI at Bosch.' },
	];

	test('tokenize drops stopwords and plural endings', () => {
		assert.deepEqual(tokenize('What projects does he use?'), ['project', 'use']);
	});

	test('rankChunks puts the matching chunk first and returns nothing for unrelated queries', () => {
		assert.equal(rankChunks('tell me about the battery service', chunks)[0].url, '/projects/battery-monitor/');
		assert.equal(rankChunks('Bosch agentic', chunks)[0].url, '/about/');
		assert.deepEqual(rankChunks('xyzzy', chunks), []);
	});

	test('rankChunks treats write, written, wrote and blog as writing', () => {
		const writing = [
			{ title: 'Writing overview', url: '/writing/', text: 'Posts: My first real blog.' },
			{ title: 'Skills', url: '/about/', text: 'Python and Kubernetes.' },
		];
		for (const q of [
			'what does he write about',
			'what has he written',
			'any blog posts?',
			'what is his latest writing',
		]) {
			assert.equal(rankChunks(q, writing)[0]?.url, '/writing/', q);
		}
	});

	test('sourcesOf lists each page once', () => {
		const hits = [
			{ ...chunks[0], title: 'Battery Monitor: How it works', score: 2 },
			{ ...chunks[0], score: 1 },
			{ ...chunks[1], score: 1 },
		];
		assert.deepEqual(sourcesOf(hits), [
			{ title: 'Battery Monitor', url: '/projects/battery-monitor/' },
			{ title: 'Stock Screener', url: '/projects/my-stock-screener/' },
		]);
	});

	test('buildSystemPrompt embeds the profile and numbered context', () => {
		const prompt = buildSystemPrompt('PROFILE TEXT', chunks.slice(0, 1), 'Ada');
		assert.match(prompt, /PROFILE\nPROFILE TEXT/);
		assert.match(prompt, /\[1\] Battery Monitor\nA Python Windows service/);
		assert.match(prompt, /Never invent articles, blog posts, projects or other items/);
		assert.match(buildSystemPrompt('p', [], 'Ada'), /\(no matching page content\)/);
	});

	test('buildMessages sends only the system prompt and the current question', () => {
		const messages = buildMessages('PROFILE', chunks.slice(0, 1), 'What has he written?', 'Ada');
		assert.deepEqual(
			messages.map((m) => m.role),
			['system', 'user'],
		);
		assert.equal(messages[1].content, 'What has he written?');
	});

	test('noAnswer names the site and avoids asserting facts', () => {
		assert.match(noAnswer('Ada Lovelace'), /Ada Lovelace's site/);
	});
});

describe('chatbot direct catalog answers', () => {
	const catalog = {
		projects: [
			{ title: 'Battery Monitor', url: '/projects/battery-monitor/', description: 'Suspends a laptop.' },
			{ title: 'Stock Screener', url: '/projects/my-stock-screener/', description: 'Screens stocks.' },
		],
		writing: [
			{ title: 'First post', url: '/writing/first/', description: 'About one thing.', date: 'Dec 1, 2026', kind: 'Post' },
			{ title: 'A note', url: '/notes/a-note/', description: 'A short note.', date: 'Nov 1, 2026', kind: 'Note' },
		],
	};

	test('lists writing with exact published titles only', () => {
		for (const q of ['What blogs has he written?', 'What has he written recently?', 'any blog posts?']) {
			const answer = catalogAnswer(q, catalog, 'Ada Lovelace');
			assert.ok(answer, q);
			assert.match(answer.text, /First post/);
			assert.match(answer.text, /A note/);
			assert.doesNotMatch(answer.text, /Big Brother/);
			assert.equal(answer.sources.length, 2);
		}
	});

	test('lists projects with exact published titles only', () => {
		const answer = catalogAnswer('What projects has he built?', catalog, 'Ada Lovelace');
		assert.ok(answer);
		assert.match(answer.text, /Battery Monitor/);
		assert.match(answer.text, /Stock Screener/);
	});

	test('leaves topic, contact and unrelated questions to retrieval', () => {
		assert.equal(catalogAnswer('What does he write about?', catalog, 'Ada Lovelace'), undefined);
		assert.equal(catalogAnswer('How can I contact him?', catalog, 'Ada Lovelace'), undefined);
		assert.equal(catalogAnswer('What is his experience?', catalog, 'Ada Lovelace'), undefined);
	});
});
