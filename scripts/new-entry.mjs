#!/usr/bin/env node
/**
 * Scaffold a new post, note or project case study.
 *
 *   npm run new -- post "Evaluating agentic RAG" --tags llm,rag
 *   npm run new -- note "kubectl debug tips" --tags kubernetes
 *   npm run new -- project "Inference benchmark lab" --tags llm,kubernetes
 *
 * Options: --date YYYY-MM-DD (default: today), --publish (create without `draft: true`).
 * Entries start as drafts: visible in `npm run dev`, excluded from production builds.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MAX_SLUG_LENGTH = 60;

export function slugify(title) {
	const ascii = title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
	let slug = ascii
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
	if (slug.length > MAX_SLUG_LENGTH) {
		const cut = slug.slice(0, MAX_SLUG_LENGTH);
		const lastBreak = cut.lastIndexOf('-');
		// Cut on a word boundary unless the title is one enormous word.
		slug = slug[MAX_SLUG_LENGTH] === '-' ? cut : lastBreak > 0 ? cut.slice(0, lastBreak) : cut;
	}
	if (!slug) throw new Error(`Cannot build a URL slug from title ${JSON.stringify(title)}`);
	return slug;
}

// JSON strings are valid YAML double-quoted scalars, so quotes and backslashes round-trip and
// tags like `2026` or `null` stay strings.
const yamlString = (value) => JSON.stringify(value);
const yamlList = (items) => `[${[...new Set(items)].map(yamlString).join(', ')}]`;

/** Today's date in the author's local time zone, as YYYY-MM-DD. */
export function localDate(date = new Date()) {
	const pad = (n) => String(n).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function frontmatter(lines, draft) {
	return ['---', ...lines, ...(draft ? ['draft: true'] : []), '---', ''].join('\n');
}

const TEMPLATES = {
	post: ({ slug, title, date, tags, draft }) => ({
		path: `src/content/writing/${slug}/index.md`,
		content:
			frontmatter(
				[
					`title: ${yamlString(title)}`,
					'description: "TODO: one sentence for listings, feeds and link previews."',
					`pubDate: ${date}`,
					`tags: ${yamlList(tags)}`,
				],
				draft,
			) + '\nStart writing here. Put images next to this file and reference them as `./image.png`.\n',
	}),
	note: ({ slug, title, date, tags, draft }) => ({
		path: `src/content/notes/${slug}.md`,
		content:
			frontmatter(
				[
					`title: ${yamlString(title)}`,
					'description: "TODO: one sentence for listings and feeds."',
					`pubDate: ${date}`,
					`tags: ${yamlList(tags)}`,
				],
				draft,
			) + '\nWhat happened, what fixed it, and the command or snippet to remember.\n',
	}),
	project: ({ slug, title, date, tags, draft }) => ({
		path: `src/content/projects/${slug}.mdx`,
		content:
			frontmatter(
				[
					`title: ${yamlString(title)}`,
					'summary: "TODO: one-line summary shown on cards."',
					'problem: "TODO: what problem does this solve, and for whom?"',
					'outcome: "TODO: what does it do now? Real, verifiable results only."',
					'stack: [TODO]',
					`tags: ${yamlList(tags)}`,
					'status: experiment',
					`startDate: ${date}`,
					'featured: false',
					'order: 100',
					'# repo: https://github.com/Sozhan308/<repo>',
				],
				draft,
			) +
			[
				'',
				'## How it works',
				'',
				'## Architecture',
				'',
				'```mermaid',
				'flowchart LR',
				'  client[Client] --> service[Service] --> store[(Store)]',
				'```',
				'',
				'## Engineering decisions',
				'',
				'## Results',
				'',
				'{/* Only real, measured numbers: latency, throughput, cost, adoption. */}',
				'',
				'## Limitations and next steps',
				'',
			].join('\n'),
	}),
};

/** True for a real calendar date in YYYY-MM-DD form; rejects values like 2026-13-01 and 2026-02-30. */
function isCalendarDate(date) {
	if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
	const parsed = new Date(`${date}T00:00:00Z`);
	return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function buildEntry({ kind, title, date, tags = [], draft = true }) {
	const template = TEMPLATES[kind];
	if (!template) {
		throw new Error(`Unknown kind ${JSON.stringify(kind)}; use one of: ${Object.keys(TEMPLATES).join(', ')}`);
	}
	if (!isCalendarDate(date)) throw new Error(`Date must be a valid YYYY-MM-DD date, got ${JSON.stringify(date)}`);
	return template({ slug: slugify(title), title, date, tags: tags.map(slugify), draft });
}

export async function createEntry(root, options) {
	const { path, content } = buildEntry(options);
	const target = join(root, path);
	await mkdir(dirname(target), { recursive: true });
	// `wx` creates the file exclusively, so a concurrent run for the same slug cannot truncate it.
	await writeFile(target, content, { encoding: 'utf8', flag: 'wx' }).catch((error) => {
		throw error.code === 'EEXIST' ? new Error(`${path} already exists`) : error;
	});
	return path;
}

async function main() {
	const { positionals, values } = parseArgs({
		allowPositionals: true,
		options: {
			tags: { type: 'string', default: '' },
			date: { type: 'string', default: localDate() },
			publish: { type: 'boolean', default: false },
		},
	});
	const [kind, title] = positionals;
	if (!kind || !title) {
		console.error('Usage: npm run new -- <post|note|project> "Title" [--tags a,b] [--date YYYY-MM-DD] [--publish]');
		process.exit(1);
	}
	const tags = values.tags
		.split(',')
		.map((t) => t.trim())
		.filter(Boolean);
	try {
		const path = await createEntry(ROOT, { kind, title, date: values.date, tags, draft: !values.publish });
		console.log(`Created ${path}`);
	} catch (error) {
		console.error(`error: ${error.message}`);
		process.exit(1);
	}
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	await main();
}
