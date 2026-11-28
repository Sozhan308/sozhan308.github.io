import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE } from '../site.config';
import { type DatedEntry, entryUrl } from './content';

export function buildFeed(context: APIContext, title: string, description: string, entries: DatedEntry[]) {
	return rss({
		title: `${SITE.name}: ${title}`,
		description,
		site: context.site!,
		items: entries.map((entry) => ({
			title: entry.data.title,
			description: entry.data.description,
			pubDate: entry.data.pubDate,
			link: entryUrl(entry),
			categories: entry.data.tags,
		})),
		customData: '<language>en-us</language>',
	});
}
