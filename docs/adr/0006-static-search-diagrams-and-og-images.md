# ADR-0006: Pagefind search, client-side Mermaid, Expressive Code and build-time OG images

- **Status:** Accepted, 2026-11-28

## Context

Case studies need architecture diagrams, the writing needs good code blocks, readers expect search, and links shared on LinkedIn or X need good preview cards. All of it has to work without a server.

## Decision

- **Search: [Pagefind](https://pagefind.app) 1.6**, run after `astro build`.
  - The **Component UI** (`<pagefind-modal>`, ⌘K) replaces the legacy `PagefindUI`.
  - Only `data-pagefind-body` regions are indexed, and `pre.mermaid` is excluded.
  - It's production-only; the dev server has no index.
- **Diagrams: `astro-mermaid`**, rendered client-side.
  - A small loader (about 2.5 KB gzipped) imports Mermaid only on pages with a diagram.
  - `useMaxWidth: false` plus CSS keeps labels legible, and wide diagrams scroll inside their own container.
- **Code: `astro-expressive-code`**, with `github-light` and `github-dark` themes, copy buttons, file titles, terminal frames and line markers.
- **OG images: [satori](https://github.com/vercel/satori) + `sharp`** in a static endpoint (`/og/**.png`). Each page gets one card, using committed fonts and the profile photo, so no network is needed.

## Consequences

- Fully static: search, diagrams and previews all work on GitHub Pages.
- Mermaid's engine is large (over 1 MB of lazy chunks). It doesn't load on pages without diagrams, and the Vite chunk-size warning limit was raised so the build log stays clean.
- Satori supports only a subset of CSS (flexbox, explicit widths, `boxSizing`). The quirks are documented in `src/lib/og.ts` and [architecture.md](../architecture.md#gotchas-found-during-the-build).

## Alternatives considered

- **Build-time Mermaid (`rehype-mermaid`):** zero client JS, but it needs Playwright and Chromium in CI and the `unified()` Markdown pipeline on Astro 7. Revisit if diagram-heavy pages become common.
- **Algolia DocSearch:** a third-party service, which conflicts with [ADR-0007](0007-no-comments-analytics-or-third-party-scripts.md).
- **One static social card for every page:** simpler, but every share would look identical.
