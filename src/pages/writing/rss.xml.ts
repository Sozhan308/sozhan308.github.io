import type { APIContext } from 'astro';
import { getWriting } from '../../lib/content';
import { buildFeed } from '../../lib/feed';

export async function GET(context: APIContext) {
	return buildFeed(context, 'writing', 'Long-form posts on agentic AI, LLM engineering and platform work.', await getWriting());
}
