# Authoring guide

This guide covers everyday writing and publishing. The commands are npm scripts; see `package.json`.

## Setup

Use Node 24: run `fnm use` or `nvm use` (both read `.nvmrc`), then `npm ci`. Alternatively, open the repo in a Codespace or dev container.

| Command | What it does |
|:--|:--|
| `npm run dev` | Live preview at http://localhost:4321. Drafts are visible and badged; search is not available |
| `npm run new -- <post\|note\|project> "Title" [--tags a,b] [--date YYYY-MM-DD] [--publish]` | Scaffold a draft |
| `npm run check` | Type-check and validate all content schemas |
| `npm run build && npm run preview` | Production build with search, served locally |
| `npm run validate` | Check internal links and anchors in `dist/` |
| `npm test` | Unit tests for the scripts |

## Pick the right format

| Kind | Use it for | Lives in |
|:--|:--|:--|
| **Note** | A fix, a command, a gotcha, a link worth commenting on. Publish the same day; imperfect is fine | `src/content/notes/<slug>.md` |
| **Post** | Deep dives, comparisons, opinions backed by evidence, tutorials | `src/content/writing/<slug>/index.md` |
| **Project** | Anything you built. Write it up when you ship it | `src/content/projects/<slug>.mdx` |

Rule of thumb, from Simon Willison's [What to blog about](https://simonwillison.net/2022/Nov/6/what-to-blog-about/): write about what you **learned**, what you **built** and what you **found**.

## Publishing flow

1. `npm run new -- note "Why my pod restarted" --tags kubernetes`
2. Write the note. Replace every `TODO` in the frontmatter.
3. Delete `draft: true`. A published entry that still contains `TODO` fails the build.
4. Open a PR. CI tests, type-checks, builds and link-checks it. Merge to deploy.
5. Share it (see [POSSE](#share-it-posse)).

## Frontmatter reference

### Writing and notes

```yaml
---
title: "Evaluating agentic RAG in production"       # required
description: "One sentence for listings, feeds and link previews."  # required
pubDate: 2026-11-28                                  # required
updatedDate: 2026-12-10                              # optional, shown as "Updated"
tags: [llm, rag, evaluation]                         # lower-case kebab-case; reuse existing tags (/tags/)
heroImage: ./architecture.png                        # writing only, optional
heroImageAlt: "Architecture of the evaluation harness"
draft: true                                          # remove to publish
---
```

### Projects (case studies)

```yaml
---
title: "LLM inference benchmark lab"
summary: "One line for cards and link previews."
problem: "What problem this solves, and for whom."
outcome: "What it does now. Real, verifiable results only."
stack: [Python, vLLM, Kubernetes, Prometheus]
tags: [llm, kubernetes]
status: experiment            # active | maintained | experiment | archived
startDate: 2026-12-01
featured: true                # featured projects appear on the home page (first 4 by order)
order: 1                      # lower = earlier
repo: https://github.com/Sozhan308/<repo>
demo: https://…               # optional
cover: ./cover.png            # optional (path relative to the .mdx)
coverAlt: "…"
---
```

The scaffold body follows the case-study structure: **How it works → Architecture → Engineering decisions → Results → Limitations and next steps**. Keep these rules:

- **No invented numbers.** Results must be measured. Leave a hidden prompt (`{/* TODO: … */}` in MDX) rather than guessing.
- **No confidential material.** Don't include employer-internal architecture, code or metrics.

## Diagrams

Use Mermaid fences in any `.md` or `.mdx`:

````markdown
```mermaid
flowchart TB
  client[Client] --> gw[Inference gateway] --> vllm[vLLM] --> gpu[(GPU / KV cache)]
```
````

- Diagrams follow the light/dark theme and render at natural size. Wide diagrams scroll horizontally.
- Prefer `flowchart TB` for pipelines with more than 4 steps so they fit the 728 px column and mobile screens.
- Sequence diagrams fit best with 4 or fewer short participant names.

## Code blocks

Code blocks are rendered by [Expressive Code](https://expressive-code.com):

````markdown
```python title="rag.py" {3-4}
def answer(question):
    hits = search(question, k=5)
    prompt = build_prompt(question, hits)  # highlighted
    return llm(prompt)                      # highlighted
```

```bash
uv run minervini scan --timeframe daily
```
````

- `title="…"` adds a file tab.
- `{n-m}` marks lines, and `ins={n}` / `del={n}` show diffs.
- Shell languages get a terminal frame.

## Images

Put images next to the post (`src/content/writing/<slug>/chart.png`) and reference them relatively: `![Throughput vs batch size](./chart.png)`. Astro optimises them to WebP. Always write meaningful alt text.

## Charts and notebooks

The site doesn't execute code ([ADR-0008](adr/0008-notebooks-live-outside-the-site.md)):

1. Run the analysis in a notebook or script in the project's own repo.
2. Export charts as PNG or SVG (`fig.savefig("chart.svg")`) and small tables as Markdown (`df.to_markdown()`).
3. Commit them next to the post, and link to the notebook for reproducibility.

## Profile data

| What | Where |
|:--|:--|
| Name, role, tagline, email, socials, nav | `src/site.config.ts` → `SITE`, `SOCIALS`, `NAV` |
| Experience, skills, certifications, education | `src/site.config.ts` (feeds About and Resume) |
| Open-source contributions | `CONTRIBUTIONS` in `src/site.config.ts` (newest first) |
| Now / Uses | `src/pages/now.md`, `src/pages/uses.md`. Bump `updated:` |
| Photo | `src/assets/images/profile.jpg` (also used in OG images) |

## Share it (POSSE)

Publish here first, then share with a link back:

- **LinkedIn:** two or three takeaways and the link. The generated OG image appears automatically.
- **X / Bluesky:** a one-line hook and the link.
- **dev.to / Medium (optional):** cross-post with `canonical_url` set to this site. Keep a platform-safe copy in `docs/crosspost/<slug>.md`: no frontmatter, no Mermaid, and image placeholders instead of relative paths. See `docs/crosspost/README.md`.
