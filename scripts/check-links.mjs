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

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function hasAnchor(html, id) {
	const value = escapeRegExp(id);
	return new RegExp(`\\sid="${value}"`).test(html) || new RegExp(`<a\\s[^>]*\\bname="${value}"`).test(html);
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
			if (fragment && target.endsWith('.html') && !hasAnchor(await readHtml(target), fragment)) {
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
