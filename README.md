# sozhan308.github.io

Source for **<https://sozhan308.github.io>**, the portfolio and technical writing of Sozhan Natarajan, Lead Engineer, Agentic AI at Bosch. It covers agentic AI, LLM engineering and the platform and DevOps foundations underneath.

The site is built with [Astro](https://astro.build), Tailwind CSS, Pagefind and Mermaid, and deployed to GitHub Pages by GitHub Actions.

## Quick start

Requires Node 24 (see `.nvmrc`; Astro needs ≥ 22.23.4).

```bash
npm ci                                              # install exact dependencies
npm run dev                                         # http://localhost:4321 (drafts visible, no search)
npm run new -- note "Something I learned" --tags kubernetes
npm run new -- post "A longer write-up" --tags llm,rag
npm run new -- project "A thing I built" --tags agentic-ai
npm test && npm run check                           # unit tests, types and content schemas
npm run build && npm run validate && npm run preview  # production build, link check, search
```

New entries start as drafts. To publish one, fill in the `TODO` fields, remove `draft: true`, then open a PR. Merging to `main` deploys.

## Documentation

| Doc | Contents |
|:--|:--|
| [SPEC.md](SPEC.md) | Purpose, audiences, information architecture, content model, requirements |
| [docs/architecture.md](docs/architecture.md) | How it's built: layout, rendering, content collections, theming, JS budget, SEO, gotchas |
| [docs/authoring.md](docs/authoring.md) | Writing posts, notes and case studies; diagrams, code, images; profile data |
| [docs/deployment.md](docs/deployment.md) | CI/CD, Pages setup, upgrades, troubleshooting, rollback, custom domain |
| [docs/references.md](docs/references.md) | Research: how top engineers build their sites and what this one adopted |
| [docs/adr/](docs/adr/) | Architecture decision records |

## Layout

```text
src/
  content/{writing,notes,projects}/   Markdown/MDX content (schemas in src/content.config.ts)
  pages/                              routes, RSS/OG/llms.txt endpoints, now.md, uses.md
  layouts/  components/  lib/         page shells, UI pieces, content/feed/OG helpers
  site.config.ts                      identity, nav, experience, skills, OSS contributions
  styles/global.css                   Tailwind v4, theme tokens, prose and Pagefind theming
scripts/                              new-entry scaffolder, link checker, tests
```
