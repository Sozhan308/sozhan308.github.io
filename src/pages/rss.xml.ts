import type { APIContext } from 'astro';
import { getNotes, getWriting } from '../lib/content';
import { buildFeed } from '../lib/feed';

export async function GET(context: APIContext) {
	const entries = [...(await getWriting()), ...(await getNotes())].sort(
		(a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
	);
	return buildFeed(context, 'writing and notes', 'Posts and short notes on agentic AI, LLM engineering and platform work.', entries);
}
