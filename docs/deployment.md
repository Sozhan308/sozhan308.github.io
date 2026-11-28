# Deployment

The site is built by GitHub Actions and served by GitHub Pages using the **artifact** flow. There is no `gh-pages` branch, and nothing generated is committed.

## Pipeline

The workflow is [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml).

| Trigger | `build` job | `deploy` job |
|:--|:--|:--|
| Pull request | `npm ci` → `npm test` → `npm run check` → `npm run build` (Astro + Pagefind) → `npm run validate` | skipped |
| Push to `main`, or manual run on `main` | same as PR, then `upload-pages-artifact` (`dist/`) | `deploy-pages` to the `github-pages` environment |

- **Node** comes from `.nvmrc` via `actions/setup-node` (npm cache enabled).
- **Permissions:**
  - The workflow default is `contents: read`.
  - Only `deploy` gets `pages: write` and `id-token: write` (OIDC).
  - No secrets are used.
- **Concurrency:** production deploys are never cancelled midway; superseded PR builds are.

## Required repository setup

Do this once per repository. It was done for this repository when the Astro site was introduced. Without it, GitHub keeps running its built-in Jekyll build on the repo root, and that is how the site ended up blank before.

1. Under **Settings → Pages → Build and deployment → Source**, choose **GitHub Actions**. Or run:

   ```bash
   gh api -X PUT repos/Sozhan308/sozhan308.github.io/pages -f build_type=workflow
   gh api repos/Sozhan308/sozhan308.github.io/pages --jq .build_type   # → "workflow"
   ```

2. Under **Settings → Environments → github-pages**, keep the default rule that allows deployments from `main` only.
3. Nothing else is needed: no tokens, no `gh-pages` branch and no `.nojekyll` (the artifact flow skips Jekyll).

## Routine maintenance

- **Dependabot** (monthly) opens one grouped PR for npm minor and patch updates, one for GitHub Actions, and separate PRs for major versions. If the PR build is green, merge it.
- **Astro major versions** (roughly every 3–9 months recently):
  1. On a branch, run `npx @astrojs/upgrade`.
  2. Read the upgrade guide at `docs.astro.build/en/guides/upgrade-to/vN/`.
  3. Run `npm run check && npm run build && npm run validate`.
  4. Click through `npm run preview`, especially a case study with diagrams and the search modal.

  Integrations (`astro-mermaid`, `astro-expressive-code`) sometimes lag a major release. Check their peer dependencies before upgrading.
- **Node:** bump `.nvmrc` and the devcontainer image together. Keep `engines.node` in `package.json` in line with Astro's own requirement.
- **Fonts:** the files in `src/assets/fonts/` are pinned copies. Refresh them only if you need new glyphs.

## Troubleshooting

| Symptom | Cause | Fix |
|:--|:--|:--|
| Live site blank, or showing the README | Pages source reverted to "Deploy from a branch" | Set the source to GitHub Actions and re-run the workflow |
| `Node.js vX is not supported by Astro!` | Local Node too old | `fnm use` / `nvm use` (reads `.nvmrc`) |
| `InvalidContentEntryDataError … TODO placeholder` | A published entry still has scaffold text | Fill in the field, or keep `draft: true` |
| `InvalidContentEntryDataError … tags` | Tag isn't lower-case kebab-case | e.g. `GitHub Actions` → `github-actions` |
| `✗ page: /link/ (missing page or file)` from `validate` | Broken internal link or anchor | Fix the link. Anchors are heading slugs (`## Agentic RAG` → `#agentic-rag`) |
| Search empty locally | Pagefind only runs during `npm run build` | `npm run build && npm run preview` |
| `deploy` fails: "Branch not allowed to deploy" | Environment protection rules | Allow `main` under Settings → Environments → github-pages |

## Rollback

Revert the bad commit on `main` (`git revert <sha>` and push), and the workflow redeploys. To redeploy a previous build without a new commit, re-run the last good "Build and deploy" run on `main` from the Actions tab.

## Custom domain

With a custom Actions workflow, GitHub ignores any `CNAME` file, so the domain is set in repository settings.

1. **Verify the domain.** Under your profile's **Settings → Pages → Verified domains**, add it. This prevents domain takeover.
2. **Add it to the repository.** Under **Settings → Pages → Custom domain**, enter the domain. Or run `gh api -X PUT repos/Sozhan308/sozhan308.github.io/pages -f cname=<domain>`.
3. **Configure DNS** as described in [GitHub's custom-domain guide](https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site), then enable **Enforce HTTPS**.
4. **Update the site URL.** Set `site` in `astro.config.mjs` and the URL in the `validate` script in `package.json`. Canonical URLs, feeds, the sitemap, `llms.txt` and OG URLs all derive from `site`.

## Alternative host: Cloudflare Pages

The output is plain static files, so Cloudflare Pages also works:

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variable:** `NODE_VERSION=24`

Keep the GitHub workflow's `build` job as the PR quality gate either way.
