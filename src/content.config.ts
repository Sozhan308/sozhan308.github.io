import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Tags are lower-case so the same topic never splits into two tag pages.
const tags = z.array(z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'tags must be lower-case kebab-case')).default([]);

// Scaffolded entries contain "TODO: …" / "[TODO]" placeholders; publishing one by accident should
// fail the build. Only the scaffold's markers match (a bare "TODO" value or list item, or "TODO:"), so a
// title like "TODO apps with LangGraph" is fine.
const PLACEHOLDER = /^\s*TODO\s*$|\bTODO:/;
const rejectPlaceholders =
	(fields: string[]) => (data: Record<string, unknown> & { draft: boolean }, ctx: z.RefinementCtx) => {
		if (data.draft) return;
		for (const field of fields) {
			const value = data[field];
			const items = Array.isArray(value) ? value : [value];
			if (items.some((item) => PLACEHOLDER.test(String(item ?? '')))) {
				ctx.addIssue({
					code: 'custom',
					path: [field],
					message: `"${field}" still contains a TODO placeholder. Replace it, or keep "draft: true".`,
				});
			}
		}
	};

const writing = defineCollection({
	loader: glob({ base: './src/content/writing', pattern: '**/*.{md,mdx}' }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			description: z.string().min(1),
			pubDate: z.coerce.date(),
			updatedDate: z.coerce.date().optional(),
			tags,
			heroImage: image().optional(),
			heroImageAlt: z.string().optional(),
			draft: z.boolean().default(false),
		})
		.superRefine(rejectPlaceholders(['title', 'description'])),
});

const notes = defineCollection({
	loader: glob({ base: './src/content/notes', pattern: '**/*.{md,mdx}' }),
	schema: z
		.object({
			title: z.string(),
			description: z.string().min(1),
			pubDate: z.coerce.date(),
			updatedDate: z.coerce.date().optional(),
			tags,
			draft: z.boolean().default(false),
		})
		.superRefine(rejectPlaceholders(['title', 'description'])),
});

// Projects are engineering case studies. `problem` and `outcome` are required so every card
// answers "why did this exist?" and "what does it do now?" without opening the page.
const projects = defineCollection({
	loader: glob({ base: './src/content/projects', pattern: '**/*.{md,mdx}' }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			summary: z.string().min(1),
			problem: z.string().min(1),
			outcome: z.string().min(1),
			stack: z.array(z.string()).min(1),
			tags,
			status: z.enum(['active', 'maintained', 'experiment', 'archived']),
			startDate: z.coerce.date(),
			featured: z.boolean().default(false),
			// Lower numbers sort first on the projects page and home page.
			order: z.number().int().default(100),
			repo: z.url().optional(),
			demo: z.url().optional(),
			cover: image().optional(),
			coverAlt: z.string().optional(),
			draft: z.boolean().default(false),
		})
		.superRefine(rejectPlaceholders(['title', 'summary', 'problem', 'outcome', 'stack'])),
});

export const collections = { writing, notes, projects };
