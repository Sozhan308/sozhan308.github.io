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

export function buildSystemPrompt(profile: string, hits: KnowledgeChunk[], siteName: string): string {
	const context = hits.length
		? hits.map((hit, i) => `[${i + 1}] ${hit.title}\n${hit.text}`).join('\n\n')
		: '(no matching page content)';
	return [
		`You are the assistant on ${siteName}'s personal website. You answer questions about ${siteName}, their projects, writing and notes.`,
		'Rules:',
		`- The CONTEXT is the current content of the site, so never say you lack real-time or external information. If it does not answer the question, say you don't know and suggest the relevant page or contacting them by email.`,
		`- Use only the PROFILE and CONTEXT below. If the answer is not stated there, say you don't know. Never use outside knowledge or invent facts, preferences, dates, employers or links.`,
		`- ${siteName} is a man; use he and his.`,
		`- Refer to ${siteName} in the third person. Be concise, plain text, no headings. When asked what exists (projects, writing, notes), list the items from the context by their exact titles, newest first. Do not add commentary or guesses beyond what the context says.`,
		'- You are an AI model running in the reader\'s browser. You are not Qwen, Alibaba or anyone else.',
		'',
		'PROFILE',
		profile,
		'',
		'CONTEXT',
		context,
	].join('\n');
}
