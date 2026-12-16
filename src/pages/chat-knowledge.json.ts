import { chunkMarkdown, type KnowledgeChunk } from '../lib/chat-knowledge';
import { type AnyEntry, entryUrl, formatDate, getNotes, getProjects, getWriting } from '../lib/content';
import { CERTIFICATIONS, CONTRIBUTIONS, EDUCATION, EXPERIENCE, SITE, SKILLS, SOCIALS } from '../site.config';

// Knowledge base for the home-page chatbot. Built from the same sources as the site (published entries
// only), so it never contains drafts, hidden TODO comments or anything that is not already public.
const pageSources = import.meta.glob<string>('./{now,uses}.md', { query: '?raw', import: 'default', eager: true });

const join = (items: readonly string[]) => items.join(', ');

function entryFacts(entry: AnyEntry): string {
	if (entry.collection === 'projects') {
		const { summary, problem, outcome, stack, status, repo, demo } = entry.data;
		return [
			summary,
			`Problem: ${problem}`,
			`Outcome: ${outcome}`,
			`Stack: ${join(stack)}. Status: ${status}.`,
			repo && `Repository: ${repo}`,
			demo && `Demo: ${demo}`,
		]
			.filter(Boolean)
			.join('\n');
	}
	return `${entry.data.description}\nPublished ${formatDate(entry.data.pubDate)}. Tags: ${join(entry.data.tags)}.`;
}

function profileChunks(): KnowledgeChunk[] {
	const about = (title: string, text: string): KnowledgeChunk => ({ title, url: '/about/', text });
	return [
		about(
			'About',
			`${SITE.name} is ${SITE.role} at ${SITE.company}, based in ${SITE.location}. ${SITE.tagline}\nEducation: ${EDUCATION.map((e) => e.degree).join('; ')}.`,
		),
		...EXPERIENCE.map((job) =>
			about(
				`Experience at ${job.company}`,
				`${job.company} (${job.period}).\n${job.roles
					.map((r) => `${r.title}: ${r.summary}${r.highlights?.length ? `\n${r.highlights.map((h) => `- ${h}`).join('\n')}` : ''}`)
					.join('\n')}`,
			),
		),
		about('Skills', SKILLS.map(({ area, items }) => `${area}: ${join(items)}`).join('\n')),
		about(
			'Certifications',
			CERTIFICATIONS.map((c) => `${c.name}, ${c.issuer}${c.year ? `, ${c.year}` : ''}`).join('\n'),
		),
		about(
			'Open source contributions',
			`Merged pull requests:\n${CONTRIBUTIONS.map((c) => `${c.repo} (${c.year}): ${c.summary}. ${c.url}`).join('\n')}`,
		),
		about(
			'Contact and links',
			`Email: ${SITE.email}\n${SOCIALS.map((s) => `${s.label}: ${s.href}`).join('\n')}\nSource code of this site: ${SITE.repo}`,
		),
	];
}

export async function GET() {
	const entries: AnyEntry[] = [...(await getProjects()), ...(await getWriting()), ...(await getNotes())];
	const projects = entries.filter((entry) => entry.collection === 'projects');
	const written = entries
		.filter((entry) => entry.collection !== 'projects')
		.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
	const describe = (e: (typeof written)[number]) =>
		`- ${e.data.title}: ${e.data.description} (${e.collection === 'notes' ? 'note' : 'post'}, ${formatDate(e.data.pubDate)})`;
	const chunks: KnowledgeChunk[] = [
		...profileChunks(),
		{
			title: 'Projects overview',
			url: '/projects/',
			text: `Projects and what they are:\n${projects.map((p) => `- ${p.data.title}: ${entryFacts(p).split('\n')[0]}`).join('\n')}`,
		},
		{
			title: 'Writing and notes overview',
			url: '/writing/',
			text: written.length
				? `Posts and notes written, newest first:\n${written.map(describe).join('\n')}`
				: 'Nothing has been published yet.',
		},
		...entries.flatMap((entry) => {
			const url = entryUrl(entry);
			const title = entry.data.title;
			return [{ title, url, text: entryFacts(entry) }, ...chunkMarkdown({ title, url, body: entry.body ?? '' })];
		}),
		...Object.entries(pageSources).flatMap(([path, body]) => {
			const name = path.match(/(\w+)\.md$/)![1];
			return chunkMarkdown({ title: name === 'now' ? 'Now' : 'Uses', url: `/${name}/`, body });
		}),
	];

	const profile = [
		`${SITE.name}: ${SITE.role} at ${SITE.company}, based in ${SITE.location}. 8+ years of experience across DevOps, AI engineering and software integration.`,
		'Focus: Agentic AI, Model Context Protocol (MCP), LLM applications and AI automation.',
		'Highlights: 10+ production MCP servers serving 1,000+ daily active engineers; internal AI marketplace with 100+ agents, skills and plugins across 20+ teams; Agentic GitHub Actions workflows for PR reviews, release management and dependency updates.',
		'Certifications: Certified Kubernetes Administrator (CKA), AWS Certified Developer – Associate.',
		SITE.tagline,
		`Site pages: Projects (${projects.map((e) => e.data.title).join('; ')}), Writing, Notes, About, Now, Uses.`,
		`Contact: ${SITE.email}`,
	].join('\n');

	// Copy for exact list answers ("what has he written / built"), so titles never come from the model.
	const catalog = {
		projects: projects.map((p) => ({
			title: p.data.title,
			url: entryUrl(p),
			description: p.data.summary,
		})),
		writing: written.map((e) => ({
			title: e.data.title,
			url: entryUrl(e),
			description: e.data.description,
			date: formatDate(e.data.pubDate),
			kind: e.collection === 'notes' ? 'Note' : 'Post',
		})),
	};

	return new Response(JSON.stringify({ profile, chunks, catalog }), {
		headers: { 'Content-Type': 'application/json; charset=utf-8' },
	});
}
