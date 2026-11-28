import type { APIRoute, GetStaticPaths } from 'astro';
import { entryDescription, getNotes, getProjects, getWriting, slugOf } from '../../lib/content';
import { type OgImageOptions, renderOgImage } from '../../lib/og';
import { SITE } from '../../site.config';

const KICKERS = { writing: 'Writing', notes: 'Note', projects: 'Project case study' } as const;

export const getStaticPaths = (async () => {
	const entries = [...(await getWriting()), ...(await getNotes()), ...(await getProjects())];
	return [
		{ params: { route: 'default' }, props: { title: SITE.name, subtitle: SITE.tagline } },
		...entries.map((entry) => ({
			params: { route: `${entry.collection}/${slugOf(entry)}` },
			props: { title: entry.data.title, subtitle: entryDescription(entry), kicker: KICKERS[entry.collection] },
		})),
	];
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
	const png = await renderOgImage(props as OgImageOptions);
	return new Response(png as BodyInit, { headers: { 'Content-Type': 'image/png' } });
};
