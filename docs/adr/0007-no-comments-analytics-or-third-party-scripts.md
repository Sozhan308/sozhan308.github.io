# ADR-0007: No comments, analytics or third-party scripts by default

- **Status:** Accepted, 2026-11-28. Partly narrowed by [ADR-0009](0009-on-device-chatbot-with-webllm.md): the home-page chatbot contacts Hugging Face, but only after the reader starts it.

## Context

Every third-party integration adds privacy obligations, maintenance and page weight. The 2025 Next.js starter shipped configuration hooks for giscus, Umami, Plausible, Mailchimp and others, and none was ever configured.

## Decision

- Ship with **no** comments, analytics, newsletter, embeds or third-party requests.
- Readers can respond through each post's "Discuss or report an issue" link (a GitHub issue), by email, or on social media.

## Consequences

- No cookie banner and nothing external to break.
- No traffic insights.

## Adding them later

Add a new ADR that supersedes this one.

- **Analytics:** prefer a cookie-less service, such as Cloudflare Web Analytics, GoatCounter or Plausible. Add its script to `BaseHead.astro`, in production only.
- **Comments:** use [giscus](https://giscus.app), backed by GitHub Discussions.
  1. Enable Discussions on the repository.
  2. Install the giscus app.
  3. Render the giscus `<script>` at the end of `EntryLayout.astro`, mapped by pathname, with the theme following `data-theme`.
