// Keyword retrieval and prompt assembly for the on-device chatbot. Runs in the browser; the corpus is
// a few dozen chunks, so BM25 over plain tokens is enough and needs no embedding model.
import type { KnowledgeChunk } from './chat-knowledge';

export interface RankedChunk extends KnowledgeChunk {
	score: number;
}

const STOPWORDS = new Set(
	`a about all also an and any are as at be been but by can could did do does for from get has have he her him his how i if in
	into is it its me my of on or our she so some than that the their them then there these they this to us was we were
	what when where which who whom why will with would you your tell please`.split(/\s+/),
);

// Words that mean "something on the Writing or Notes pages", so "what has he written" finds the right chunks.
const ALIASES: Record<string, string> = {
	write: 'writing',
	written: 'writing',
	wrote: 'writing',
	blog: 'writing',
	article: 'writing',
	essay: 'writing',
	post: 'writing',
	recent: 'latest',
	newest: 'latest',
};

/** Lower-case word tokens without stopwords; a trailing "s" is dropped so "projects" matches "project". */
export function tokenize(text: string): string[] {
	return (text.toLowerCase().match(/[a-z0-9]+/g) ?? [])
		.filter((token) => !STOPWORDS.has(token))
		.map((token) => (token.length > 3 && token.endsWith('s') ? token.slice(0, -1) : token));
}

/** BM25 ranking. The title is counted twice so a question naming a project finds that project first. */
export function rankChunks(query: string, chunks: KnowledgeChunk[], limit = 4): RankedChunk[] {
	const terms = [...new Set(tokenize(query).map((token) => ALIASES[token] ?? token))];
	if (!terms.length || !chunks.length) return [];
	const docs = chunks.map((chunk) => tokenize(`${chunk.title} ${chunk.title} ${chunk.text}`));
	const averageLength = docs.reduce((sum, doc) => sum + doc.length, 0) / docs.length || 1;
	const k1 = 1.5;
	const b = 0.75;

	const scored = chunks.map((chunk, index) => {
		const doc = docs[index];
		let score = 0;
		for (const term of terms) {
			const termFrequency = doc.filter((token) => token === term).length;
			if (!termFrequency) continue;
			const documentFrequency = docs.filter((other) => other.includes(term)).length;
			const idf = Math.log(1 + (docs.length - documentFrequency + 0.5) / (documentFrequency + 0.5));
			score += (idf * termFrequency * (k1 + 1)) / (termFrequency + k1 * (1 - b + (b * doc.length) / averageLength));
		}
		return { ...chunk, score };
	});
	return scored
		.filter((chunk) => chunk.score > 0)
		.sort((a, b) => b.score - a.score)
		.slice(0, limit)
		// A small model gets distracted by weak matches, so keep only chunks close to the best one.
		.filter((chunk, _, top) => chunk.score >= top[0].score * 0.6);
}

/** Pages to cite under an answer: unique URLs of the retrieved chunks, best first. */
export function sourcesOf(hits: RankedChunk[], limit = 3): { title: string; url: string }[] {
	const seen = new Set<string>();
	const sources: { title: string; url: string }[] = [];
	for (const { title, url } of hits) {
		if (seen.has(url)) continue;
		seen.add(url);
		sources.push({ title: title.split(': ')[0], url });
	}
	return sources.slice(0, limit);
}

/** Reply used when retrieval finds no page content relevant to the question, without calling the model. */
export function noAnswer(siteName: string): string {
	return `I couldn't find anything about that on ${siteName}'s site. Try asking about his projects, writing, notes or experience.`;
}

export interface CatalogEntry {
	title: string;
	url: string;
	description: string;
	date?: string;
	kind?: string;
}

export interface Catalog {
	projects: CatalogEntry[];
	writing: CatalogEntry[];
}

export interface DirectAnswer {
	text: string;
	sources: { title: string; url: string }[];
}

/**
 * Exact answers for "what has he written / built" questions, built straight from the published
 * entries. A small model can invent titles even with context, so enumeration never reaches it.
 */
export function catalogAnswer(question: string, catalog: Catalog, siteName: string): DirectAnswer | undefined {
	const q = question.toLowerCase();
	// "What does he write about?" asks for themes, not a list, so leave it to retrieval.
	const asksAboutTopics = /\b(about|topics?)\b/.test(q);
	const writingIntent =
		!asksAboutTopics &&
		/\b(blogs?|articles?|posts?|essays?|writing|writings|written|wrote|notes?)\b/.test(q) &&
		/\b(what|which|list|show|any|recent|latest|all|has|have|did)\b/.test(q);
	const projectIntent =
		!asksAboutTopics &&
		/\bprojects?\b/.test(q) &&
		/\b(what|which|list|show|any|all|has|have|did|built|build)\b/.test(q);

	if (writingIntent) {
		const onlyNotes = /\bnotes?\b/.test(q) && !/\b(blogs?|articles?|posts?|essays?|writing|written|wrote)\b/.test(q);
		const items = onlyNotes ? catalog.writing.filter((entry) => entry.kind === 'Note') : catalog.writing;
		if (!items.length) return { text: `${siteName} has not published anything yet.`, sources: [] };
		const posts = items.filter((entry) => entry.kind !== 'Note').length;
		const notes = items.length - posts;
		const counts = [
			posts ? `${posts} ${posts === 1 ? 'post' : 'posts'}` : '',
			notes ? `${notes} ${notes === 1 ? 'note' : 'notes'}` : '',
		]
			.filter(Boolean)
			.join(' and ');
		const lines = items.map(
			(entry) =>
				`• ${entry.title} (${entry.kind}${entry.date ? `, ${entry.date}` : ''}): ${entry.description}`,
		);
		return {
			text: `${siteName} has published ${counts}:\n\n${lines.join('\n')}`,
			sources: items.map(({ title, url }) => ({ title, url })),
		};
	}

	if (projectIntent) {
		const items = catalog.projects;
		if (!items.length) return { text: `${siteName} has not published any projects yet.`, sources: [] };
		const lines = items.map((entry) => `• ${entry.title}: ${entry.description}`);
		return {
			text: `${siteName} has built ${items.length} ${items.length === 1 ? 'project' : 'projects'}:\n\n${lines.join('\n')}`,
			sources: items.map(({ title, url }) => ({ title, url })),
		};
	}

	return undefined;
}

export interface ChatMessage {
	role: 'system' | 'user';
	content: string;
}

/** Messages for a single question. Turns are standalone: earlier turns are never sent back to the model. */
export function buildMessages(
	profile: string,
	hits: KnowledgeChunk[],
	question: string,
	siteName: string,
): ChatMessage[] {
	return [
		{ role: 'system', content: buildSystemPrompt(profile, hits, siteName) },
		{ role: 'user', content: question },
	];
}

export function buildSystemPrompt(profile: string, hits: KnowledgeChunk[], siteName: string): string {
	const context = hits.length
		? hits.map((hit, i) => `[${i + 1}] ${hit.title}\n${hit.text}`).join('\n\n')
		: '(no matching page content)';
	return [
		`You are the assistant on ${siteName}'s personal website. You answer questions about ${siteName}, his projects, writing and notes.`,
		'Rules:',
		`- The CONTEXT is the current content of the site, so never say you lack real-time or external information. If it does not answer the question, say you don't know and suggest the relevant page or contacting him by email.`,
		`- Use only the PROFILE and CONTEXT below. If the answer is not stated there, say you don't know. Never use outside knowledge or invent facts, preferences, dates, employers, titles, names or links. Never invent articles, blog posts, projects or other items.`,
		`- When asked what exists (projects, writing, notes), list only the items whose exact titles appear in CONTEXT, newest first. If CONTEXT has two items, list exactly those two. Do not add other titles or commentary.`,
		`- ${siteName} is a man; use he and his. Refer to him in the third person. Be concise, plain text, no headings, no markdown.`,
		'- You are an AI model running in the reader\'s browser. You are not Qwen, Alibaba or anyone else.',
		'',
		'PROFILE',
		profile,
		'',
		'CONTEXT',
		context,
	].join('\n');
}
