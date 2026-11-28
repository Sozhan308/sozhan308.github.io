# ADR-0003: Deploy with GitHub Actions and the Pages artifact flow; PR builds are the quality gate

- **Status:** Accepted, 2026-11-28

## Context

Pages was set to "Deploy from a branch: `main` / (root)". GitHub's Jekyll build rendered the empty `README.md`, so the live site was blank. Generated output had also been committed (`_site/`), which polluted diffs.

## Decision

- **Deploy from CI.** Build in GitHub Actions and publish with `actions/upload-pages-artifact` and `actions/deploy-pages`. The Pages source is **GitHub Actions**, and `dist/` is never committed.
- **Gate every change.** Pull requests run the full build without deploying:

  ```text
  npm ci → npm test → npm run check → npm run build → npm run validate
  ```

- **Least privilege.** The workflow default is `contents: read`. Only the deploy job has `pages: write` and `id-token: write`.

## Consequences

- No `gh-pages` branch and no generated files in history.
- Broken content, types or internal links can't reach production.
- Deploys depend on Actions minutes, which are negligible for a public repository.

## Alternatives considered

- **`withastro/action`:** concise, but it hides the steps. Explicit steps let the PR gate run the tests, type check and link check, and keep the pipeline readable as a portfolio piece.
- **Cloudflare Pages:** a good alternative host (Cloudflare now owns Astro). It isn't needed for a `<user>.github.io` site. Instructions are in [deployment.md](../deployment.md#alternative-host-cloudflare-pages).
