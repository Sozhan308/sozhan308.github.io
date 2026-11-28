# ADR-0002: Start from the minimal official starter, with an explicit upgrade policy

- **Status:** Accepted, 2026-11-28

## Context

Astro themes such as AstroPaper (5.2k★), Cactus and Erudite are polished, but:

- they bring 360+ extra packages, mostly tooling;
- they carry their authors' opinions, including Markdown-pipeline choices during Astro 7's Sätteri transition;
- none has both notes and project case studies.

The official `blog` starter has 5 dependencies (about 300 packages). Astro's major-version cadence is the main maintenance risk ([ADR-0001](0001-use-astro.md)).

## Decision

1. **Start from the starter.** Begin with `npm create astro@latest -- --template blog`, keep its structure (content collections, `BaseHead`, Fonts API), and write our own components. Borrow patterns, not code:
   - satori OG images and Pagefind, from AstroPaper;
   - the posts-plus-notes split, from Cactus;
   - the projects schema, from Erudite.
2. **Admit dependencies deliberately.** Each runtime dependency must earn its place. The current set is:

   | Area | Packages |
   |:--|:--|
   | Astro core and integrations | `astro`, `@astrojs/mdx`, `@astrojs/rss`, `@astrojs/sitemap` |
   | Images | `sharp` |
   | Styling | `tailwindcss`, `@tailwindcss/vite`, `@tailwindcss/typography` |
   | Code blocks | `astro-expressive-code` |
   | Diagrams | `astro-mermaid`, `mermaid` |
   | OG images | `satori` |

   Dev-only: `@astrojs/check`, `typescript`, `pagefind`. In total that is 576 locked packages, about half the Next.js starter's 1,162.
3. **Upgrade policy.**
   - Node is pinned in `.nvmrc`, and CI reads it.
   - Dependabot opens monthly grouped minor/patch PRs and separate PRs for major versions.
   - Astro majors are adopted deliberately with `npx @astrojs/upgrade`, behind the full CI gate, after checking that `astro-mermaid` and `astro-expressive-code` support the new major.
4. **Scripts.** Tooling scripts use Node's standard library only (`node:test`, `node:util.parseArgs`), with no test framework dependency.

## Consequences

- There is more code of our own (about 25 small components and pages) than with a theme, but every line is understood and documented ([architecture.md](../architecture.md)).
- There is no upstream theme to merge from, and no theme abandonment risk.
- `npm audit` currently reports moderate advisories in build-time-only transitive dependencies (`satori` → `fflate`, `@tailwindcss/typography` → `postcss-selector-parser`). They don't affect the static output. Dependabot will pick up fixes.
