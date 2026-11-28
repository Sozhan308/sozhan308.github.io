# ADR-0008: Executable notebooks live outside the site; commit their outputs

- **Status:** Accepted, 2026-11-28

## Context

Quarto's main advantage for an AI engineer is executing Python in posts, with frozen outputs. Astro has no equivalent, and no maintained Astro notebook integration was found (November 2026).

Running code during the site build would also bring back problems: a Python toolchain in CI, secrets for LLM APIs, and non-deterministic builds.

## Decision

- **Run code in the project's own repository.** Analysis, benchmarks and evaluations live there (or in a notebook linked from the post), never in this site's build.
- **Commit the outputs.** Charts go next to the post as PNG or SVG, and small tables as Markdown (`df.to_markdown()`). The post links to the notebook or script that produced them.
- **Show code as code.** Posts use plain code fences with Expressive Code.

## Consequences

- Site builds stay fast, deterministic and secret-free.
- Results are reproducible from the linked source, which suits case studies anyway: the code belongs with the project.
- Chart images are regenerated manually when the analysis changes.

## Alternatives considered

- **Hybrid: Quarto renders `.qmd` to Markdown, and Astro publishes it.** It adds a second toolchain. Revisit if notebook-heavy posts become frequent.
- **Interactive charts with an island component** (e.g. Observable Plot). This is possible later for specific posts without changing the architecture.
