// Turns site content into small plain-text chunks for the on-device chatbot. Pure functions only (no
// Astro imports) so they run under `node --test`.

export interface KnowledgeChunk {
	title: string;
	url: string;
	text: string;
}

export const MAX_CHUNK_CHARS = 900;

const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---\r?\n/;
// MDX comments (`{/* TODO */}`) and HTML comments are authoring notes, never content.
const COMMENTS = /\{\/\*[\s\S]*?\*\/\}|<!--[\s\S]*?-->/g;
const MODULE_LINES = /^(?:import|export)\s.*$/gm;
const HEADING = /^(#{1,3})\s+(.+?)\s*#*$/;

/** Markdown/MDX to readable plain text: no frontmatter, comments, imports, fences, tags or link syntax. */
export function plainText(markdown: string): string {
	return markdown
		.replace(FRONTMATTER, '')
		.replace(COMMENTS, '')
		.replace(MODULE_LINES, '')
		.replace(/^\s*```[^\n]*$/gm, '')
		.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
		.replace(/<\/?[A-Za-z][^>]*>/g, '')
		.replace(/[*_`]{1,3}/g, '')
		.replace(/^\s*[-*+]\s+/gm, '- ')
		.replace(/[ \t]+\n/g, '\n')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

/** Split text into pieces of at most `max` characters, preferring paragraph then sentence boundaries. */
function pack(text: string, max: number): string[] {
	const pieces: string[] = [];
	const units = text
		.split(/\n{2,}/)
		.flatMap((paragraph) => (paragraph.length <= max ? [paragraph] : paragraph.split(/(?<=[.!?])\s+/)))
		.flatMap((unit) => unit.match(new RegExp(`[\\s\\S]{1,${max}}`, 'g')) ?? []);
	let current = '';
	for (const unit of units) {
		if (current && current.length + unit.length + 2 > max) {
			pieces.push(current);
			current = '';
		}
		current = current ? `${current}\n\n${unit}` : unit;
	}
	if (current) pieces.push(current);
	return pieces;
}

/** Chunk a Markdown/MDX document by heading, so each chunk keeps its section name for retrieval. */
export function chunkMarkdown(options: { title: string; url: string; body: string; maxChars?: number }): KnowledgeChunk[] {
	const { title, url, body, maxChars = MAX_CHUNK_CHARS } = options;
	const source = body.replace(FRONTMATTER, '').replace(COMMENTS, '');
	const sections: { heading: string; lines: string[] }[] = [{ heading: '', lines: [] }];
	let inFence = false;
	for (const line of source.split(/\r?\n/)) {
		if (/^\s*```/.test(line)) inFence = !inFence;
		const heading = inFence ? null : HEADING.exec(line);
		if (heading) sections.push({ heading: plainText(heading[2]), lines: [] });
		else sections.at(-1)!.lines.push(line);
	}
	return sections.flatMap(({ heading, lines }) =>
		pack(plainText(lines.join('\n')), maxChars).map((text) => ({
			title: heading ? `${title}: ${heading}` : title,
			url,
			text,
		})),
	);
}
