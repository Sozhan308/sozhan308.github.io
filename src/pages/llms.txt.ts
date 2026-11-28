import type { APIContext } from 'astro';
import { type AnyEntry, entryDescription, entryUrl, getNotes, getProjects, getWriting } from '../lib/content';
import { SITE } from '../site.config';

// https://llmstxt.org: a Markdown index that helps LLMs and agents find the important pages.
export async function GET(context: APIContext) {
	const site = context.site!;
	const link = (title: string, path: string, description: string) => `- [${title}](${new URL(path, site)}): ${description}`;
	const section = (heading: string, entries: AnyEntry[]) =>
		entries.length ? [`## ${heading}`, '', ...entries.map((e) => link(e.data.title, entryUrl(e), entryDescription(e))), ''] : [];

	const body = [
		`# ${SITE.name}`,
		'',
		`> ${SITE.description}`,
		'',
		'## About',
		'',
		link('About', '/about/', 'Background, experience, certifications and contact details.'),
		link('Resume', '/resume/', 'Printable resume.'),
		link('Now', '/now/', 'What I am currently focused on.'),
		'',
		...section('Projects', await getProjects()),
		...section('Writing', await getWriting()),
		...section('Notes', await getNotes()),
	].join('\n');

	return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
