#!/usr/bin/env node
/**
 * Fail the build if any internal link or anchor in the built site is broken.
 *
 *   node scripts/check-links.mjs dist https://sozhan308.github.io
 *
 * Checks every href/src in the built HTML that points at this site (relative, root-relative, or an
 * absolute URL on the site's own origin): the target file must exist, and a #fragment must match an
 * element id (or <a name>) in the target page. External URLs are not fetched. Text inside
 * <pre>/<code>/<script>/<style> is ignored, so code samples that look like attributes are not links.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ATTRIBUTE = /\s(?:href|src)="([^"]*)"/g;
const RAW_TEXT = /(<(pre|code|script|style)\b[^>]*>)[\s\S]*?(<\/\2>)/g;
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const BASE = 'https://site.invalid';

async function listFiles(dir) {
	const entries = await readdir(dir, { recursive: true, withFileTypes: true });
	return entries
		.filter((e) => e.isFile())
		.map((e) => relative(dir, join(e.parentPath, e.name)).split(sep).join('/'));
}

/** Site URL path for a built HTML file: `about/index.html` → `/about/`. */
function pageUrl(file) {
	return `/${file}`.replace(/(^|\/)index\.html$/, '$1');
}

/** Candidate files a URL path can be served from on GitHub Pages. */
function candidates(pathname) {
	const path = decodeURIComponent(pathname).replace(/^\//, '');
	if (path === '' || path.endsWith('/')) return [`${path}index.html`];
	return [path, `${path}/index.html`, `${path}.html`];
}

const COMMENT = /<!--[\s\S]*?-->/g;
const SCRIPT_TEXT = /(<(script|style|textarea|title)\b[^>]*>)[\s\S]*?(<\/\2>)/gi;
const START_TAG = /<([a-z][^\s/>]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/gi;
const TAG_ATTRIBUTE = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

/** Every id (and <a name>) declared on a real element; text, comments and script contents are skipped. */
function anchorIds(html) {
	const ids = new Set();
	const markup = html.replace(COMMENT, '').replace(SCRIPT_TEXT, '$1$3');
	for (const [, tag, attributes] of markup.matchAll(START_TAG)) {
		for (const [, name, ...values] of attributes.matchAll(TAG_ATTRIBUTE)) {
			const key = name.toLowerCase();
			if (key === 'id' || (key === 'name' && tag.toLowerCase() === 'a')) {
				ids.add((values.find((v) => v !== undefined) ?? '').replaceAll('&amp;', '&'));
			}
		}
	}
	return ids;
}

/** Resolve a raw attribute value to a same-site URL, or null if it points elsewhere. */
function toInternalUrl(raw, file, siteOrigin) {
	const value = raw.replaceAll('&amp;', '&');
	if (value.startsWith('//')) return null;
	if (SCHEME.test(value)) {
		if (!siteOrigin) return null;
		const url = new URL(value);
		return url.origin === siteOrigin ? url : null;
	}
	return new URL(value, BASE + pageUrl(file));
}

export async function findBrokenLinks(distDir, { site } = {}) {
	const siteOrigin = site ? new URL(site).origin : undefined;
	const files = await listFiles(distDir);
	const fileSet = new Set(files);
	const htmlCache = new Map();
	const readHtml = async (file) => {
		if (!htmlCache.has(file)) htmlCache.set(file, await readFile(join(distDir, file), 'utf8'));
		return htmlCache.get(file);
	};
	const anchorCache = new Map();
	const readAnchors = async (file) => {
		if (!anchorCache.has(file)) anchorCache.set(file, anchorIds(await readHtml(file)));
		return anchorCache.get(file);
	};

	const broken = [];
	let checked = 0;
	for (const file of files.filter((f) => f.endsWith('.html'))) {
		// Keep opening tags (e.g. <script src>) but drop their text content.
		const html = (await readHtml(file)).replace(RAW_TEXT, '$1$3');
		for (const [, raw] of html.matchAll(ATTRIBUTE)) {
			if (!raw) continue;
			const url = toInternalUrl(raw, file, siteOrigin);
			if (!url) continue;
			checked += 1;
			const target = candidates(url.pathname).find((c) => fileSet.has(c));
			if (!target) {
				broken.push({ page: file, link: raw, reason: 'missing page or file' });
				continue;
			}
			const fragment = decodeURIComponent(url.hash.slice(1));
			if (fragment && target.endsWith('.html') && !(await readAnchors(target)).has(fragment)) {
				broken.push({ page: file, link: raw, reason: `no element with id "${fragment}"` });
			}
		}
	}
	return { checked, broken };
}

async function main() {
	const [distDir = 'dist', site] = process.argv.slice(2);
	const { checked, broken } = await findBrokenLinks(distDir, { site });
	for (const { page, link, reason } of broken) console.error(`✗ ${page}: ${link} (${reason})`);
	console.log(`Checked ${checked} internal links in ${distDir}: ${broken.length} broken.`);
	if (broken.length > 0) process.exit(1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	await main();
}
