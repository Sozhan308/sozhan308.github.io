# ADR-0001: Build the site with Astro as a static site

- **Status:** Accepted, 2026-11-28
- **Supersedes:** the Next.js starter (2025), the Quarto scaffold (May 2026) and a Quarto prototype (Nov 2026, not merged)

## Context

The site's goal is to position its owner for AI platform and AI infrastructure roles. It needs:

- project case studies with architecture diagrams;
- technical writing plus short notes;
- a resume;
- low maintenance.

Earlier attempts failed on maintenance. The Next.js starter brought about 1,160 packages and never got past template content. The Quarto scaffold was never configured, and the live site was blank.

During this rebuild, a complete Quarto version was built and verified first. It worked, but it offered limited layout control for case studies (Bootstrap and listing templates). The owner then asked for a comparison with Astro, backed by research ([references.md](../references.md)). The research found:

- Framework choice doesn't predict credibility: 27 top engineers' sites run on 11 different stacks.
- Astro gives the most design control for case studies, with zero JavaScript by default and typed content.
- Ten engineers' sites, several infra or AI focused, were verified as built with Astro (Klabnik, Rickard, Shankar, Steinberger, Browne, …).
- Astro is MIT-licensed. Cloudflare acquired the Astro company in January 2026, which funds its development, and has committed to open governance.

## Decision

Build the site with **Astro 7** in static output mode, deployed to GitHub Pages.

## Consequences

**Positive**

- Full control over layouts and components (case-study pages, cards, resume) without a client-side framework.
- Content collections with Zod schemas enforce the case-study structure and catch errors at build time.
- First-party integrations for MDX, RSS, sitemap, images and fonts, plus a large ecosystem.
- The output is plain static files, portable to any host.

**Negative**

- Astro changes quickly: four major versions in three years, and two in 2026. Mitigations are in [ADR-0002](0002-start-from-the-minimal-official-starter.md).
- There is no native executable-notebook support, which Quarto had ([ADR-0008](0008-notebooks-live-outside-the-site.md)).
- It needs a Node toolchain (Node ≥ 22.23.4).

## Alternatives considered

- **Quarto:** the lowest maintenance and native Python execution, but the weakest layout control. A complete prototype was built during this rebuild and set aside.
- **Next.js:** maximum flexibility, but overkill for a static portfolio, and the owner's own history shows the churn cost.
- **Hugo:** very fast and very stable (a single binary), but Go templates are awkward for rich case-study components.
- **Jekyll / MkDocs:** fine for blogs and docs, but weaker for a portfolio. Material for MkDocs reaches end of life in 2027.
