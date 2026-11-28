import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { findBrokenLinks } from './check-links.mjs';
import { buildEntry, createEntry, localDate, slugify } from './new-entry.mjs';

const DATE = '2026-11-28';
let root;

beforeEach(async () => {
	root = await mkdtemp(join(tmpdir(), 'site-'));
});

afterEach(async () => {
	await rm(root, { recursive: true, force: true });
});

const frontmatterValue = (content, key) => content.match(new RegExp(`^${key}: (.*)$`, 'm'))?.[1];

describe('slugify', () => {
	test('normalises case, punctuation and accents', () => {
		assert.equal(slugify('  Déjà vu: RAG & MCP in prod!  '), 'deja-vu-rag-mcp-in-prod');
	});

	test('truncates long titles on a word boundary', () => {
		const slug = slugify('word '.repeat(30));
		assert.ok(slug.length <= 60);
		assert.match(slug, /^(word-)*word$/);
	});

	test('keeps 60 characters when the title is one long word', () => {
		assert.equal(slugify('a'.repeat(100)), 'a'.repeat(60));
	});

	test('rejects titles without usable characters', () => {
		assert.throws(() => slugify('!!! ???'), /Cannot build a URL slug/);
	});
});

describe('new entries', () => {
	test('a post is a draft in its own folder under writing/, with normalised tags', () => {
		const { path, content } = buildEntry({ kind: 'post', title: 'Evaluating RAG', date: DATE, tags: ['LLM', 'rag'] });
		assert.equal(path, 'src/content/writing/evaluating-rag/index.md');
		assert.equal(frontmatterValue(content, 'pubDate'), DATE);
		assert.deepEqual(JSON.parse(frontmatterValue(content, 'tags')), ['llm', 'rag']);
		assert.equal(frontmatterValue(content, 'draft'), 'true');
	});

	test('tags are de-duplicated and stay strings even when numeric or YAML keywords', () => {
		const { content } = buildEntry({ kind: 'note', title: 'x', date: DATE, tags: ['2026', 'null', 'LLM', 'llm'] });
		assert.deepEqual(JSON.parse(frontmatterValue(content, 'tags')), ['2026', 'null', 'llm']);
	});

	test('the default date is the local calendar date', () => {
		assert.equal(localDate(new Date(2026, 10, 28, 1, 30)), '2026-11-28');
	});

	test('a published note has no draft flag', () => {
		const { path, content } = buildEntry({ kind: 'note', title: 'kubectl tips', date: DATE, draft: false });
		assert.equal(path, 'src/content/notes/kubectl-tips.md');
		assert.equal(frontmatterValue(content, 'draft'), undefined);
	});

	test('a project scaffold includes the case-study fields', () => {
		const { path, content } = buildEntry({ kind: 'project', title: 'Inference lab', date: DATE });
		assert.equal(path, 'src/content/projects/inference-lab.mdx');
		for (const key of ['summary', 'problem', 'outcome', 'stack', 'status', 'startDate']) {
			assert.ok(frontmatterValue(content, key), `missing ${key}`);
		}
	});

	test('titles with quotes and backslashes round-trip', () => {
		const title = 'Why "agentic" \\ isn\'t magic';
		const { content } = buildEntry({ kind: 'post', title, date: DATE });
		assert.equal(JSON.parse(frontmatterValue(content, 'title')), title);
	});

	test('rejects unknown kinds and malformed dates', () => {
		assert.throws(() => buildEntry({ kind: 'page', title: 'x', date: DATE }), /Unknown kind/);
		assert.throws(() => buildEntry({ kind: 'note', title: 'x', date: '28/11/2026' }), /YYYY-MM-DD/);
		assert.throws(() => buildEntry({ kind: 'note', title: 'x', date: '2026-13-01' }), /YYYY-MM-DD/);
		assert.throws(() => buildEntry({ kind: 'note', title: 'x', date: '2026-02-30' }), /YYYY-MM-DD/);
	});

	test('refuses to overwrite an existing entry', async () => {
		const path = await createEntry(root, { kind: 'note', title: 'Same title', date: DATE });
		assert.match(await readFile(join(root, path), 'utf8'), /title: "Same title"/);
		await assert.rejects(createEntry(root, { kind: 'note', title: 'Same title', date: DATE }), /already exists/);
	});
});

describe('findBrokenLinks', () => {
	const SITE = 'https://example.dev';

	beforeEach(async () => {
		await mkdir(join(root, 'about'));
		await writeFile(join(root, 'about', 'index.html'), '<meta name="description" content="x"><h2 id="contact">Contact</h2>');
		await writeFile(join(root, 'feed.xml'), '<rss/>');
	});

	test('reports missing pages and anchors, ignores external links', async () => {
		await writeFile(
			join(root, 'index.html'),
			[
				'<a href="/about/">ok</a>',
				'<a href="about/#contact">ok anchor</a>',
				'<a href="/feed.xml">ok file</a>',
				'<a href="https://example.com/missing">external</a>',
				'<a href="mailto:me@example.com">mail</a>',
				'<a href="/missing/">broken page</a>',
				'<a href="/about/#nope">broken anchor</a>',
			].join('\n'),
		);

		const { checked, broken } = await findBrokenLinks(root, { site: SITE });

		assert.equal(checked, 5);
		assert.deepEqual(
			broken.map((b) => b.link),
			['/missing/', '/about/#nope'],
		);
	});

	test('checks absolute links to the site itself', async () => {
		await writeFile(join(root, 'index.html'), `<a href="${SITE}/about/">ok</a> <a href="${SITE}/gone/">broken</a>`);
		const { broken } = await findBrokenLinks(root, { site: SITE });
		assert.deepEqual(
			broken.map((b) => b.link),
			[`${SITE}/gone/`],
		);
	});

	test('only ids on real elements count as anchors, including ids on code elements', async () => {
		await writeFile(
			join(root, 'about', 'index.html'),
			[
				'<pre><code>&lt;div id="example"&gt;</code></pre>',
				'<!-- <div id="commented"> -->',
				'<script>const html = \'<div id="scripted">\';</script>',
				"<pre id='real-code'><code>x</code></pre>",
			].join('\n'),
		);
		await writeFile(
			join(root, 'index.html'),
			['example', 'commented', 'scripted', 'real-code'].map((id) => `<a href="/about/#${id}">x</a>`).join('\n'),
		);
		const { broken } = await findBrokenLinks(root, { site: SITE });
		assert.deepEqual(
			broken.map((b) => b.link),
			['/about/#example', '/about/#commented', '/about/#scripted'],
		);
	});

	test('ignores attribute-like text in code and does not treat meta names as anchors', async () => {
		await writeFile(
			join(root, 'index.html'),
			[
				'<p><code>&lt;img src="diagram.png"&gt;</code></p>',
				'<pre class="x"><code>href="/nowhere/"</code></pre>',
				'<script type="module" src="/missing.js"></script>',
				'<a href="/about/#description">meta name is not an anchor</a>',
			].join('\n'),
		);
		const { broken } = await findBrokenLinks(root, { site: SITE });
		assert.deepEqual(
			broken.map((b) => b.link),
			['/missing.js', '/about/#description'],
		);
	});
});
