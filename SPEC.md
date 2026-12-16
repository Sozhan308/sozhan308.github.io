# sozhan308.github.io: Specification

This spec covers what the site at <https://sozhan308.github.io> must do and the constraints it works under. For how it is built, see [docs/architecture.md](docs/architecture.md); for why it is built this way, see the decision records in [docs/adr/](docs/adr/).

## 1. Purpose

The site is Sozhan Natarajan's professional home on the web, aimed at **AI platform and AI infrastructure engineering** roles. It has four jobs:

1. **Position him clearly.** Within about 30 seconds a hiring manager or engineering lead should understand three things:
   - he has strong DevOps and platform foundations;
   - he builds and operates AI systems, not just API integrations;
   - he can prove both with working projects and writing.
2. **Show proof of work.** Projects are presented as engineering case studies (problem, architecture, decisions, results, limitations), alongside merged open-source PRs and a printable resume.
3. **Be the canonical home for his writing.** Long-form posts and short notes are published here first and shared elsewhere with a link back (POSSE).
4. **Stay cheap to maintain.** Publishing a note takes minutes, the site builds and deploys without babysitting, and dependencies stay deliberately small.

**Positioning line** (home page): *"I build production-grade agentic AI systems, and the platform and DevOps foundations they run on."*

## 2. Audiences

| Audience | Needs | Served by |
|:--|:--|:--|
| Hiring managers, recruiters | Who he is, what he has done and how to reach him, in under a minute | Home hero, featured projects, `/resume/`, `/about/` |
| Engineers and peers | Depth: architecture, decisions, code; somewhere to subscribe | Case studies, writing, notes, RSS, search, tags |
| The author | Write in Markdown, preview locally, merge to publish | `npm run new`, `npm run dev`, CI deploy on merge |
| Machines (search engines, LLMs, feed readers, social previews) | Structured, crawlable content | Sitemap, RSS, `llms.txt`, Open Graph images, JSON-LD |

## 3. Principles

These come from a review of top engineers' sites; see [docs/references.md](docs/references.md).

- **Content is the hero.** No skill bars, star ratings, invented metrics or decorative animation, and no fabricated numbers anywhere: results appear only once they have been measured.
- **Positioning first, then proof, then writing.** This is the pattern shared by Chip Huyen, Eugene Yan and Hamel Husain.
- **Case studies over link lists.** Every project answers *problem → how it works → decisions → results → limitations*, enforced by the content schema.
- **Two lanes of writing.** Polished posts sit alongside low-friction notes/TILs (Simon Willison, Hamel Husain, Julia Evans).
- **Own your content (POSSE).** The site has RSS feeds and canonical URLs, and is the publication of record.
- **Static, private and fast.** There is no server, no cookies and no third-party requests until a reader opts in to the on-device chatbot ([ADR-0009](docs/adr/0009-on-device-chatbot-with-webllm.md)). Fonts are self-hosted and JavaScript is minimal.
- **Boring to operate.** The toolchain is pinned, dependencies stay few, and quality gates run on every PR, with decisions recorded as ADRs.

## 4. Information architecture

| URL | Source | Purpose |
|:--|:--|:--|
| `/` | `src/pages/index.astro` | Narrative hero (photo, role, positioning, links), 6-card Explore grid with live counts (projects, writing, notes, open source, about, resume), latest 3 posts, latest 3 notes |
| `/projects/` | `src/pages/projects/index.astro` | All case-study cards, plus open-source contributions (`#open-source`) |
| `/projects/<slug>/` | `src/content/projects/<slug>.mdx` | Case study: status, links, Problem/Outcome/Stack summary, then the body |
| `/writing/` | `src/pages/writing/index.astro` | Posts grouped by year, with descriptions |
| `/writing/<slug>/` | `src/content/writing/<slug>/index.md(x)` | A post (images co-located in its folder) |
| `/notes/` | `src/pages/notes/index.astro` | All notes, with descriptions |
| `/notes/<slug>/` | `src/content/notes/<slug>.md(x)` | A note |
| `/tags/`, `/tags/<tag>/` | `src/pages/tags/` | Topic index across projects, writing and notes |
| `/about/` | `src/pages/about.astro` | Bio, skills, experience timeline, certifications, open source, education, contact |
| `/resume/` | `src/pages/resume.astro` | Print-ready one-page resume generated from the same profile data |
| `/now/`, `/uses/` | `src/pages/now.md`, `uses.md` | [/now](https://nownownow.com/about) and [/uses](https://uses.tech) pages with "Last updated" |
| `/404.html` | `src/pages/404.astro` | Not-found page (GitHub Pages serves it for unknown paths) |
| `/rss.xml`, `/writing/rss.xml`, `/notes/rss.xml` | `src/pages/**/rss.xml.ts` | Feeds: everything, posts only, notes only |
| `/og/**.png` | `src/pages/og/[...route].png.ts` | 1200×630 social preview per page, generated at build time |
| `/sitemap-index.xml`, `/robots.txt`, `/llms.txt` | integration + endpoints | Crawling and LLM-friendly index |
| `/pagefind/*` | generated after build | Static search index and UI |

**Navigation**
- **Header:** Projects · Writing · Notes · About · search (⌘K) · theme toggle.
- **Footer:** Now · Uses · Resume · Tags · RSS · Source · social links.

## 5. Content model

The schemas live in [`src/content.config.ts`](src/content.config.ts). A content error fails the build.

| Collection | Required fields | Optional |
|:--|:--|:--|
| `writing` | `title`, `description`, `pubDate` | `updatedDate`, `tags`, `heroImage` + `heroImageAlt`, `draft` |
| `notes` | `title`, `description`, `pubDate` | `updatedDate`, `tags`, `draft` |
| `projects` | `title`, `summary`, `problem`, `outcome`, `stack[]`, `status` (`active`/`maintained`/`experiment`/`archived`), `startDate` | `tags`, `featured`, `order`, `repo`, `demo`, `cover` + `coverAlt`, `draft` |

- **Tags** must be lower-case kebab-case, so one topic never splits across two tag pages.
- **Drafts** (`draft: true`) are visible in `npm run dev` and absent from production pages, feeds, tags, search, sitemap, OG images and `llms.txt`.
- **Placeholder guard.** A published entry (not a draft) whose key fields still contain `TODO` fails the build.
- **Profile data** lives in [`src/site.config.ts`](src/site.config.ts): identity, navigation, socials, experience, skills, certifications, education and open-source contributions. It is the single source for the About and Resume pages and for JSON-LD.

## 6. Functional requirements

| ID | Requirement |
|:--|:--|
| FR-1 | Writing and notes are listed newest first, with date, title and description. Drafts are badged in dev |
| FR-2 | Projects render as cards (status, year, summary, top 5 stack items) and as case-study pages with a Problem/Outcome/Stack summary |
| FR-3 | Tag pages list every project, post and note carrying the tag |
| FR-4 | Three RSS 2.0 feeds with absolute links: all writing, posts only, notes only |
| FR-5 | Full-text search across content pages (⌘K/Ctrl+K modal), fully client-side, indexing only page bodies (no navigation, footers or diagram source) |
| FR-6 | Light and dark themes follow the OS until the reader toggles, then the choice persists. No flash of the wrong theme |
| FR-7 | Every page has a canonical URL, a meta description, Open Graph/Twitter `summary_large_image` metadata and a generated 1200×630 image. Posts add `BlogPosting` and the home page adds `Person` JSON-LD |
| FR-8 | Code blocks are syntax-highlighted with copy buttons and optional file titles. Mermaid diagrams render in both themes at legible size, scrolling horizontally when wider than the column |
| FR-9 | `/resume/` prints to a clean A4 page (navigation hidden) |
| FR-10 | `npm run new -- <post\|note\|project> "Title"` scaffolds a valid draft and refuses to overwrite |
| FR-11 | Every article links to its source file. Posts and notes also link to "Discuss or report an issue" on GitHub |

## 7. Non-functional requirements

- **Performance.** Zero framework JavaScript. The home page ships about 7 KB of gzipped CSS and about 2.5 KB of gzipped JS (the Mermaid lazy-loader). Mermaid's engine (more than 1 MB) loads only on pages containing a diagram. Images are optimised to WebP at build time.
- **Accessibility.**
  - Semantic landmarks, a skip link, visible focus rings, `aria-current` navigation, labelled icon links and alt text.
  - WCAG AA contrast:

    | Element | Light | Dark |
    |:--|:--|:--|
    | Text | 16.5:1 | 15.2:1 |
    | Links | 6.4:1 | 8.7:1 |
    | Muted text | 6.8:1 | 7.2:1 |

- **Responsiveness.** No horizontal page overflow at 360, 390, 768 or 1280 px. Wide diagrams scroll inside their own container.
- **Privacy.** No cookies, analytics, embeds or third-party requests, except the optional on-device chatbot, which downloads its model from Hugging Face only after the reader presses "Start chat" ([ADR-0009](docs/adr/0009-on-device-chatbot-with-webllm.md)). Fonts (Newsreader, Inter, JetBrains Mono; OFL) are self-hosted.
- **Reproducibility.**
  - Node is pinned in `.nvmrc` (24, which satisfies Astro's `>=22.23.4`) and dependencies by `package-lock.json`.
  - Builds need no network access and no secrets.
- **Quality gates on every PR:** unit tests, then `astro check` (types and content schemas), then the build, then the internal link and anchor check.
- **Security.** Least-privilege workflow permissions. Pages deploys via OIDC in a separate job. No repository secrets.
- **Maintainability.** Dependabot opens grouped minor/patch PRs monthly, with major versions as separate PRs. Decisions are recorded as ADRs.

## 8. Build and deployment

```text
PR:            npm ci → npm test → astro check → astro build → pagefind → link check
push to main:  same build → upload dist/ as Pages artifact → deploy-pages (github-pages environment)
```

The GitHub Pages source must be **GitHub Actions**. Setup, upgrades and troubleshooting are covered in [docs/deployment.md](docs/deployment.md).

## 9. Out of scope (possible future work)

- **Comments, analytics, newsletter.** See [ADR-0007](docs/adr/0007-no-comments-analytics-or-third-party-scripts.md) for how to add them deliberately.
- **Talks/speaking page and a "start here" page.** Add them once there are at least 5 posts or a talk.
- **Executable notebooks inside the site.** See [ADR-0008](docs/adr/0008-notebooks-live-outside-the-site.md).
- **Full-content RSS** (feeds carry descriptions today).
- **Custom domain** (see [deployment.md](docs/deployment.md#custom-domain)).
- **External link checking.**

## 10. Acceptance criteria for this rebuild

- [x] `npm test` (15 tests), `npm run check` (0 errors), `npm run build` (0 warnings) and `npm run validate` (0 broken internal links) all pass locally on Node 24.
- [x] Home, Projects, every case study, Writing, Notes, Tags, About, Resume, Now, Uses and 404 render in light and dark modes with no horizontal overflow at 360 to 1280 px.
- [x] Mermaid diagrams render in both themes with legible labels, and search returns section-level results.
- [x] Drafts are excluded from production output. Publishing an entry with TODO placeholders fails the build.
- [x] Case studies contain only facts verifiable from the linked repositories. Gaps are left as hidden author prompts.
- [ ] The PR build is green in GitHub Actions, and after merge the deploy job publishes <https://sozhan308.github.io>.
