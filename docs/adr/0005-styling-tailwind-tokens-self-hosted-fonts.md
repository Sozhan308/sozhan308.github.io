# ADR-0005: Tailwind v4 with CSS-variable tokens, `data-theme` dark mode and self-hosted fonts

- **Status:** Accepted, 2026-11-28; amended by [ADR-0010](0010-warm-editorial-visual-refresh.md) (palette and serif font)

## Context

The visual direction is that of an engineering publication: restrained, content-first, dark and light, with no decorative animation. Dark mode has to coordinate several independently styled parts: page CSS, prose, Expressive Code, Mermaid and Pagefind.

## Decision

- **Tailwind CSS v4** through `@tailwindcss/vite`. The legacy `@astrojs/tailwind` integration is unmaintained for Astro 7. `@tailwindcss/typography` styles prose.
- **Colour tokens** as CSS variables (`--site-*`) for `:root` and `[data-theme='dark']`, exposed to Tailwind with `@theme inline`. Components use semantic utilities (`text-muted`, `border-line`) and never hard-coded colours. The palette meets WCAG AA:

  | Element | Light | Dark |
  |:--|:--|:--|
  | Text | 15.8:1 | 15.3:1 |
  | Links | 6.5:1 | 8.0:1 |
  | Muted text | 6.1:1 | 7.4:1 |

- **Dark mode via `html[data-theme]`.**
  - An inline script sets it before first paint: the stored choice, otherwise the OS preference.
  - Tailwind's `dark:` variant, Expressive Code (`themeCssSelector`), Mermaid (`autoTheme`) and Pagefind (`--pf-*` variables) all key off it.
- **Fonts.** Inter (variable) and JetBrains Mono are self-hosted through Astro's Fonts API from files committed with their OFL licences. Inter is preloaded.
- **Whitespace.** `compressHTML: true`, because Astro 7's `'jsx'` default removes meaningful spaces between text and elements across lines.

## Consequences

- No third-party font requests, and the site works offline.
- Retheming means editing six variables.
- About 69 KB of WOFF2 font files, cached across pages.

## Alternatives considered

- **System fonts only:** zero bytes, but less control over typography. That was the choice in the Quarto prototype.
- **Fontsource provider in the Fonts API:** fetches at build time, which breaks offline and deterministic builds.
