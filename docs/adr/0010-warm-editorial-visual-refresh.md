# ADR-0010: Warm editorial visual refresh inspired by arpitbhayani.me

- **Status:** Accepted, 2026-12-16
- **Amends:** [ADR-0005](0005-styling-tailwind-tokens-self-hosted-fonts.md) (palette and fonts)

## Context

The November 2026 rebuild gave the site a complete content model, case studies, search, feeds and a chatbot, with a cool white/blue Inter theme. A review of [arpitbhayani.me](https://arpitbhayani.me/) surfaced four presentation patterns that suit this site's goals:

- a narrative, first-person home hero with inline links to work and writing;
- an "Explore" card grid that maps every surface at a glance, using live counts;
- a structured multi-column footer;
- a warm, editorial reading environment (paper tones, serif headings/prose, restrained accent).

The site's content volume is small but real (5 case studies, 2 posts, 1 note, 7 merged upstream PRs), so counts must be computed from content collections and config, never written by hand.

## Decision

- **Palette and type.** Move the `--site-*` tokens to a warm paper/ink palette with a brick accent (`#9a3f24`) in light mode and warm charcoal with a terracotta accent (`#e8a07a`) in dark mode. Add **Newsreader** (variable, normal + italic; OFL) as the self-hosted serif for headings, the home hero and article prose. Inter remains for UI and JetBrains Mono for labels, dates and code. Contrast remains WCAG AA; see the table in `SPEC.md` §7.
- **Home page.** Replace the compact hero and selected-projects section with:
  - a narrative hero ("Hey, I'm Sozhan") with inline links to Bosch, writing, notes, projects and upstream contributions;
  - a six-card **Explore work & writing** grid (`ExploreGrid`/`ExploreCard`); the Open source card links to `/projects/#open-source` and no separate nav item is added;
  - latest 3 writing and note entries side by side;
  - the existing on-device chatbot button.
- **Canvas.** `BaseLayout` accepts a `wide` prop (`max-w-5xl`) for the home page, Projects index and Tags; article pages, About and Resume keep the `max-w-3xl` reading column. Header and footer are always `max-w-5xl`.
- **Footer.** Four light columns: Explore, About, Elsewhere and Meta (RSS, `llms.txt`, source).
- **Section pages.** A shared `PageHeader` adds a monospace eyebrow with live counts (`Writing · 2 posts`, `Notes · 1 note`, `Projects · 5 case studies`) above serif page titles.

Content model, navigation, search, chatbot, feeds, OG images, tests and deployment are unchanged.

## Consequences

- Two additional WOFF2 files (~122 KB) ship and are cached; Newsreader and Inter are both preloaded.
- Retheming still means editing the six `--site-*` variables and the serif fallback in `astro.config.mjs`.
- Counts on the home grid update automatically as content is added, so the page will look fuller over time without code changes.
- The profile photo is now a headshot (`src/assets/images/profile.jpg`), also used in generated OG cards.

## Alternatives considered

- **Warm palette without a serif:** lower risk, but keeps the generic SaaS feel.
- **Match Arpit's full hub structure (Videos, Courses, Bookshelf, Talks, etc.):** rejected because those sections would be empty; the SPEC says to add sections only when there is content.
- **Fold Open source into the Projects card (five cards):** rejected because the 7 merged PRs (including vLLM and pandoc) are distinct proof for AI platform roles and a sixth card fills the 3×2 grid cleanly.
