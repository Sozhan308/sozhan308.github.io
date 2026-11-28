# ADR-0004: Typed content collections: writing, notes and project case studies

- **Status:** Accepted, 2026-11-28

## Context

Engineers with effective sites separate polished posts from low-friction notes (Hamel Husain, Simon Willison, Julia Evans). For job-seeking, explicit case studies, as on Dillon Browne's `/work` page, communicate more than a list of links. Portfolios also tend to drift into unverifiable claims and placeholder text.

## Decision

- **Collections.** Three collections in `src/content.config.ts`, each with a Zod schema:
  - **`writing`** (`/writing/<slug>/`): folder per post, so images sit next to it.
  - **`notes`** (`/notes/<slug>/`): single files.
  - **`projects`** (`/projects/<slug>/`): case studies with required `summary`, `problem`, `outcome`, `stack` and `status`. The page shows a Problem/Outcome/Stack summary before the body, and the scaffold body follows *How it works → Architecture → Decisions → Results → Limitations*.
- **URLs.** Slugs come from file names, without dates, so URLs are short and stable.
- **Tags.** A single lower-case kebab-case tag namespace across all collections, with `/tags/<tag>/` pages.
- **Drafts.** `draft: true` keeps an entry out of production. The filter lives in one function (`isPublished`), so pages, feeds, tags, OG images and `llms.txt` agree.
- **Placeholder guard.** A published entry whose key fields contain `TODO` fails the build. Scaffolds start full of `TODO`s, so forgetting to fill one in can't ship.
- **Profile data.** Identity, experience, skills, certifications and open-source contributions live in typed `src/site.config.ts`. About, Resume and JSON-LD all read from it, so there is one source of truth.

## Consequences

- Every case study answers the same questions, and errors fail fast, at build time rather than in production.
- Changing a schema means updating existing entries. `npm run check` points to each one.
- Case-study content must be factual. Unknown results stay as hidden `{/* TODO */}` prompts in MDX rather than invented numbers.
