import type { APIContext } from 'astro';
import { getNotes } from '../../lib/content';
import { buildFeed } from '../../lib/feed';

export async function GET(context: APIContext) {
	return buildFeed(context, 'notes', 'Short notes and TILs: Kubernetes, CI/CD, LLM tooling and other gotchas.', await getNotes());
}
