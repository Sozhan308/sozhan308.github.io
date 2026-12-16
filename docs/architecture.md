# Architecture

This document describes how the site is put together. For *what* it must do, see [SPEC.md](../SPEC.md); for *why* each choice was made, see [adr/](adr/).

## History

The repository has been rebuilt several times. The history explains a few of the choices below.

| Period | Stack | Outcome |
|:--|:--|:--|
| Early 2025 | Hand-written HTML/CSS/JS ("streaming service" theme) | Placeholder content (fake ratings, articles, certifications); editing meant hand-editing HTML |
| Mid 2025 | [tailwind-nextjs-starter-blog](https://github.com/timlrx/tailwind-nextjs-starter-blog) (Next.js 15, Contentlayer, about 1,160 packages) | Never got past template content; abandoned |
| May 2026 | Quarto scaffold | `_site/` was committed while Pages served the repo root through Jekyll, so the live site was blank |
| Nov 2026 | Quarto prototype, never merged | Worked, but limited layout control for case studies ([ADR-0001](adr/0001-use-astro.md)) |
| Nov 2026 (current) | **Astro 7, from the minimal official starter** | This document |

## System overview

```mermaid
flowchart LR
  subgraph repo[Repository]
    content["src/content/**<br/>writing · notes · projects"]
    profile["src/site.config.ts<br/>profile data"]
    pages["src/pages/**<br/>routes + endpoints"]
  end
  repo --> build["astro build<br/>schemas · HTML · images · RSS · OG · sitemap"]
  build --> pf["pagefind<br/>search index"] --> check["link checker"] --> artifact["dist/ → Pages artifact"] --> live["sozhan308.github.io"]
```

There is no server, database or runtime. Everything is static files on GitHub Pages' CDN.

## Repository layout

```text
.
├── astro.config.mjs          # Integrations (mermaid → expressive-code → mdx → sitemap), fonts, Vite/Tailwind
├── src/
│   ├── content.config.ts     # Collections + Zod schemas (writing, notes, projects) + TODO guard
│   ├── site.config.ts        # Identity, nav, socials, experience, skills, certifications, OSS PRs
│   ├── content/
│   │   ├── writing/<slug>/index.md(x)   # Posts; images live next to the post
│   │   ├── notes/<slug>.md(x)           # Notes / TILs
│   │   └── projects/<slug>.mdx          # Case studies
│   ├── pages/
│   │   ├── index.astro, about.astro, resume.astro, 404.astro, now.md, uses.md
│   │   ├── writing/ notes/ projects/    # index.astro + [...slug].astro (+ rss.xml.ts)
│   │   ├── tags/                        # index.astro + [tag].astro
│   │   ├── og/[...route].png.ts         # Build-time OG images
│   │   └── rss.xml.ts, llms.txt.ts, robots.txt.ts, chat-knowledge.json.ts
│   ├── layouts/              # BaseLayout (shell), EntryLayout (posts/notes), ProjectLayout, PageLayout (md pages)
│   ├── components/           # BaseHead (SEO + theme init), Header, Footer, ThemeToggle, cards, lists, Icon
│   ├── lib/                  # content.ts (queries, slugs, drafts), feed.ts (RSS), og.ts (satori renderer), chat-knowledge.ts + chat-retrieval.ts (chatbot)
│   ├── scripts/              # chatbot.ts (home-page WebLLM chat) and chat-worker.ts
│   ├── styles/global.css     # Tailwind v4 + typography, theme tokens, prose/Mermaid/Pagefind styling
│   └── assets/               # fonts (Newsreader, Inter, JetBrains Mono + OFL licences), profile photo
├── public/favicon.svg
├── scripts/                  # new-entry.mjs, check-links.mjs, scripts.test.mjs (node:test)
├── .github/workflows/deploy.yml, .github/dependabot.yml
├── .nvmrc                    # Node 24
└── SPEC.md, README.md, docs/
```

## Build pipeline

1. **Content sync and validation.** Astro's `glob()` loaders read Markdown/MDX from `src/content/*` and validate frontmatter against the Zod schemas.
   - Invalid content fails the build: missing fields, bad tags, or `TODO` placeholders in a published entry.
   - The entry `id` comes from the file path. Folder-style posts (`slug/index.md`) are normalised by `slugOf()` in `src/lib/content.ts`.
2. **Markdown processing.** Astro 7 uses Sätteri as its Markdown processor. Integration order matters:
   1. `astro-mermaid` turns ```` ```mermaid ```` fences into `<pre class="mermaid">`;
   2. `astro-expressive-code` highlights all other code blocks (Shiki themes `github-light`/`github-dark`, copy button, frames);
   3. `@astrojs/mdx` handles `.mdx`.
3. **Routing.** `getStaticPaths()` in each `[...slug].astro` builds one page per published entry. Draft filtering lives in a single place, `isPublished()` in `src/lib/content.ts`, so pages, feeds, tags, OG images and `llms.txt` all agree.
4. **Assets.**
   - `astro:assets` converts images to WebP.
   - The Fonts API self-hosts Newsreader (variable, normal + italic), Inter (variable) and JetBrains Mono, and preloads Newsreader and Inter.
5. **Endpoints.**
   - `og/[...route].png.ts` renders an image for the default card and each entry. It uses [satori](https://github.com/vercel/satori) with the Inter `.woff` files and profile photo from the repo, then `sharp`, so it needs no network.
   - The RSS endpoints use `@astrojs/rss`.
   - `llms.txt` lists every page with its description.
6. **After `astro build`.**
   - `pagefind --site dist --exclude-selectors pre.mermaid` indexes only elements marked `data-pagefind-body` (article bodies, About, Now, Uses). Diagram source is excluded.
   - `scripts/check-links.mjs` verifies every internal `href`/`src` and `#fragment` in `dist/`.

## Theming

- **Tokens.** These CSS custom properties (`--site-bg`, `--site-fg`, `--site-muted`, `--site-accent`, `--site-line`, `--site-surface`) are defined for `:root` and `[data-theme='dark']`. Tailwind v4 maps them to utilities through `@theme inline` (`bg-bg`, `text-muted`, `border-line`, …), so components never hard-code colours.
- **Dark mode.**
  - An inline script in `BaseHead` sets `html[data-theme]` before first paint: the stored choice, otherwise the OS preference.
  - `ThemeToggle` flips the attribute and stores it in `localStorage`. Until the reader picks a theme, the site keeps following OS changes.
  - Tailwind's `dark:` variant, Expressive Code (`themeCssSelector`), Mermaid (`autoTheme`) and Pagefind (`--pf-*` variables) all key off the same attribute.
- **Prose and headings.** `@tailwindcss/typography`'s `--tw-prose-*` variables are overridden unlayered with the theme tokens, so `.prose` needs no `prose-invert`. Prose, `h1`–`h4` and the hero use the Newsreader serif; UI, labels and code stay sans/mono. The palette is the warm paper/ink theme from [ADR-0010](adr/0010-warm-editorial-visual-refresh.md).
- **Whitespace.** `compressHTML: true` restores HTML whitespace rules. Astro 7's default `'jsx'` mode drops the space between text and an element on the next line.

## JavaScript budget

| Script | Where | Size |
|:--|:--|:--|
| Theme init (inline, blocking) | every page | < 0.5 KB |
| Theme toggle (inline module) | every page | < 1 KB |
| Mermaid lazy-loader | every page | about 2.5 KB gz; imports Mermaid only if `.mermaid` exists |
| Mermaid engine + diagram types | pages with diagrams | over 1 MB, lazy chunks |
| Pagefind Component UI | every page (production only) | loads its index on demand |
| Chatbot button and dialog | home page | about 4 KB gz; loads WebLLM only when opened |
| WebLLM library + worker | home page, after the chat is opened | about 6 MB each, lazy chunks |
| Model weights (Hugging Face) | after "Start chat" | about 300 MB, cached by the browser |

No UI framework (React/Vue/Svelte) is used.

## SEO and syndication

- Canonical URLs, meta descriptions, Open Graph and Twitter `summary_large_image` tags, and per-page OG images.
- JSON-LD: `Person` on the home page and `BlogPosting` on posts and notes.
- `@astrojs/sitemap` produces `sitemap-index.xml`, which `robots.txt` references.
- RSS: `/rss.xml` (everything), `/writing/rss.xml` and `/notes/rss.xml`.
- `llms.txt` ([llmstxt.org](https://llmstxt.org)), so LLMs and agents can find the important pages.

## Gotchas found during the build

| Symptom | Cause | Fix in this repo |
|:--|:--|:--|
| `Node.js v22.22.2 is not supported by Astro!` | Astro 7.4 needs Node ≥ 22.23.4 | `.nvmrc` = 24; CI reads it via `setup-node` |
| "© 2026Name", "in<a>Notes</a>" | Astro 7's `compressHTML: 'jsx'` default | `compressHTML: true` |
| OG footer pushed off the canvas | satori defaults to `content-box` | `boxSizing: 'border-box'` on the root node |
| OG text not wrapping | satori sizes flex children to content | Explicit `width` on text nodes |
| Mermaid labels tiny | `useMaxWidth` plus CSS `max-width: 100%` and flex shrink | `useMaxWidth: false`, `max-width: none`, `flex-shrink: 0`, `justify-content: safe center` |
| Search excerpts showing diagram source | Pagefind indexes `pre.mermaid` text | `--exclude-selectors pre.mermaid` |
| Build warning about chunks over 500 kB | Mermaid's and WebLLM's lazily loaded chunks | `vite.build.chunkSizeWarningLimit: 7000` |
| Chatbot does not start | No WebGPU, or an MLC model id missing from WebLLM's prebuilt list | Use a browser with WebGPU; keep `CHAT.model` in sync with the installed `@mlc-ai/web-llm` version |
| `>=` shown as "≥" in code | JetBrains Mono ligatures; Expressive Code's `all: unset` drops inherited settings | `font-variant-ligatures: none` on code, plus a higher-specificity rule for `.expressive-code pre > code` |
