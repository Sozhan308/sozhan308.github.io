import { type CollectionEntry, getCollection } from 'astro:content';

export type WritingEntry = CollectionEntry<'writing'>;
export type NoteEntry = CollectionEntry<'notes'>;
export type ProjectEntry = CollectionEntry<'projects'>;
export type DatedEntry = WritingEntry | NoteEntry;
export type AnyEntry = DatedEntry | ProjectEntry;

// Drafts are visible in `astro dev` and excluded from production builds (pages, feeds, tags, search).
const isPublished = ({ data }: { data: { draft: boolean } }) => import.meta.env.DEV || !data.draft;

const byNewest = (a: DatedEntry, b: DatedEntry) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf();

export async function getWriting(): Promise<WritingEntry[]> {
	return (await getCollection('writing', isPublished)).sort(byNewest);
}

export async function getNotes(): Promise<NoteEntry[]> {
	return (await getCollection('notes', isPublished)).sort(byNewest);
}

export async function getProjects(): Promise<ProjectEntry[]> {
	return (await getCollection('projects', isPublished)).sort(
		(a, b) => a.data.order - b.data.order || b.data.startDate.valueOf() - a.data.startDate.valueOf(),
	);
}

/** URL slug for an entry. Folder-style entries (`my-post/index.mdx`) use the folder name. */
export function slugOf(entry: { id: string }): string {
	return entry.id.replace(/\/index$/, '');
}

export function entryUrl(entry: AnyEntry): string {
	return `/${entry.collection}/${slugOf(entry)}/`;
}

export function ogImageUrl(entry?: AnyEntry): string {
	return entry ? `/og/${entry.collection}/${slugOf(entry)}.png` : '/og/default.png';
}

export function readingMinutes(body = ''): number {
	const words = body.split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.round(words / 220));
}

export function formatDate(date: Date): string {
	return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function entryDescription(entry: AnyEntry): string {
	return entry.collection === 'projects' ? entry.data.summary : entry.data.description;
}

/** Every tag used across writing, notes and projects, with the entries that use it. */
export async function getTagIndex(): Promise<Map<string, AnyEntry[]>> {
	const entries: AnyEntry[] = [...(await getWriting()), ...(await getNotes()), ...(await getProjects())];
	const index = new Map<string, AnyEntry[]>();
	for (const entry of entries) {
		for (const tag of entry.data.tags) {
			index.set(tag, [...(index.get(tag) ?? []), entry]);
		}
	}
	return new Map([...index.entries()].sort(([a], [b]) => a.localeCompare(b)));
}
