# Architecture decision records

These are short records of the decisions that shape this repository, in a lightweight [MADR](https://adr.github.io/madr/) style: context, decision, consequences and alternatives.

To change a decision, add a new ADR that supersedes the old one rather than rewriting history.

| ADR | Decision | Status |
|:--|:--|:--|
| [0001](0001-use-astro.md) | Build the site with Astro as a static site | Accepted, 2026-11-28 |
| [0002](0002-start-from-the-minimal-official-starter.md) | Start from the minimal official starter, with an explicit upgrade policy | Accepted, 2026-11-28 |
| [0003](0003-deploy-with-github-actions-pages-artifact.md) | Deploy with GitHub Actions and the Pages artifact flow; PR builds are the quality gate | Accepted, 2026-11-28 |
| [0004](0004-typed-content-collections-and-case-studies.md) | Typed content collections: writing, notes and project case studies | Accepted, 2026-11-28 |
| [0005](0005-styling-tailwind-tokens-self-hosted-fonts.md) | Tailwind v4 with CSS-variable tokens, `data-theme` dark mode and self-hosted fonts | Accepted, 2026-11-28; amended by 0010 |
| [0006](0006-static-search-diagrams-and-og-images.md) | Pagefind search, client-side Mermaid, Expressive Code and build-time OG images | Accepted, 2026-11-28 |
| [0007](0007-no-comments-analytics-or-third-party-scripts.md) | No comments, analytics or third-party scripts by default | Accepted, 2026-11-28 |
| [0008](0008-notebooks-live-outside-the-site.md) | Executable notebooks live outside the site; commit their outputs | Accepted, 2026-11-28 |
| [0009](0009-on-device-chatbot-with-webllm.md) | On-device home-page chatbot with WebLLM; model pulled from Hugging Face on demand | Accepted, 2026-11-28 |
| [0010](0010-warm-editorial-visual-refresh.md) | Warm editorial visual refresh: Newsreader serif, warm paper palette, narrative hero and Explore grid | Accepted, 2026-12-16 |
