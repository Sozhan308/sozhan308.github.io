# References: how top engineers build their sites

This research was done in November 2026 to choose the stack and structure. Stacks were verified from each site's live HTML: `generator` meta tags, asset paths such as `/_astro/` or `/_next/`, and response headers.

## Engineers' sites (27 checked)

| Person | Site | Stack | What's worth copying |
|:--|:--|:--|:--|
| Hamel Husain | hamel.dev | Quarto | Separate **Notes** lane (llm, k8s, actions…) beside polished posts; an OSS page grouped by project |
| Eugene Yan | eugeneyan.com | Hugo | One-line positioning; **Start Here** map of best posts; Prototyping page; `.md` twin of every page plus `llms.txt` |
| Chip Huyen | huyenchip.com | Jekyll | Opens with "I work to bring AI into production"; hub pages |
| Simon Willison | simonwillison.net | Django | TILs and link blog; "write about what you learned, built and found" |
| Philipp Schmid | philschmid.de | Next.js | ⌘K search, OG images, `/projects` list with role ("Maintainer") |
| Lilian Weng | lilianweng.github.io | Hugo | Long-form only; archive, search, tags |
| Julia Evans | jvns.ca | Hugo | Archive by category; Projects, TIL, Talks |
| Mitchell Hashimoto | mitchellh.com | Next.js | Short bio with product credits |
| Brendan Gregg | brendangregg.com | Hand-edited HTML | Topic hub pages (flame graphs, USE method). Proof that the framework doesn't matter |
| Jason Liu | jxnl.co | MkDocs Material | Start Here and Resume pages |
| Matt Rickard | mattrickard.com | **Astro** | About-as-home: "currently building / previously Google" |
| Shreya Shankar | sh-reya.com | **Astro** | Bio, CV, research |
| Lee Robinson, Dan Abramov, Josh Comeau, Brittany Chiang, Guillermo Rauch, Paco Coursey | leerob.com, overreacted.io, … | Next.js | Minimal writing-first home pages; Brittany's one-page About/Experience/Projects |

**Stacks across the 27 sites:** Next.js 8, Hugo 5, Jekyll 4, Astro 2, hand-written HTML 2, and one each of Quarto, MkDocs, Django, SvelteKit, React Router and Substack.

**Main finding:** the framework doesn't predict credibility. What the strong sites share:

- a one-line positioning statement;
- proof of work;
- regular writing;
- curated entry points;
- RSS.

More verified Astro sites by engineers:

- Steve Klabnik (Rust, ex-Oxide; uses Pagefind)
- Peter Steinberger (AI-agent tooling)
- Dillon Browne (Staff Engineer and Cloud Architect, Kubernetes and AI infra). His `/work` page has 8 case studies, the closest match to this site's goal.
- TkDodo (TanStack Query)
- Josh Goldberg (typescript-eslint)
- Nate Moore (Astro co-creator)
- Cassidy Williams
- Maggie Appleton

## Templates surveyed

| Template | Stars | Stack | Notes |
|:--|:--|:--|:--|
| satnaing/astro-paper | 5.2k | Astro 7, TW4 | Best-maintained Astro blog theme: Pagefind, satori OG images. No projects section. 667 packages |
| chrismwilliams/astro-theme-cactus | 1.8k | Astro 7, TW4 | Posts **and notes**, Pagefind, OG images |
| jktrn/astro-erudite | 884 | Astro 7 | **Projects collection** schema; no search |
| astro-micro / astro-nano / fuwari / astrofy | 0.5k–5.2k | Astro 4–6 | Stale or heavy |
| timlrx/tailwind-nextjs-starter-blog | 10.6k | Next 15 | This repo's 2025 base: 1,162 packages |
| once-ui magic-portfolio | 1.4k | Next 16 | CC BY-NC licence; needs a server for some features |
| hugo-PaperMod / blowfish | 14.1k / 2.9k | Hugo | Very light; Go templates |
| al-folio | 16.4k | Jekyll | Academic-oriented |
| Material for MkDocs | 27.7k | MkDocs | End of life announced for 2027-05 |

**Decision:** use the minimal official Astro `blog` starter and borrow patterns rather than fork a theme ([ADR-0002](adr/0002-start-from-the-minimal-official-starter.md)):

- satori OG images and Pagefind, from AstroPaper;
- the posts-plus-notes split, from Cactus;
- the projects schema, from Erudite.

## Conventions adopted

- [/now](https://nownownow.com/about) (Derek Sivers) and [/uses](https://uses.tech) pages.
- [POSSE](https://indieweb.org/POSSE): publish here, then syndicate with a link back.
- [Learn in public](https://www.swyx.io/learn-in-public) (swyx): the Notes lane.
- [llms.txt](https://llmstxt.org): an index for LLMs and agents.

## Deliberately not adopted

- **Skill bars, ratings and badge walls:** unverifiable, and they age badly.
- **Comments, analytics, newsletter:** see [ADR-0007](adr/0007-no-comments-analytics-or-third-party-scripts.md).
- **Talks and Start Here pages:** add them once there is enough content.
