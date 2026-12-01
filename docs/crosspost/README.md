# Cross-posting notes

These files are platform-safe copies of posts published on the site. They exist because Medium and
dev.to do not support relative images or Mermaid diagrams.

## Order of operations

1. Set `draft: false` in the post's `index.md`, build and deploy it to the site.
2. Check that the canonical URL resolves.
3. Cross-post the matching file in this folder, with the canonical URL set on the platform.
4. Publish here first. The site is the publication of record (see `SPEC.md`, POSSE).

## `webllm-chatbot-on-my-site.md`

- **Canonical URL:** `https://sozhan308.github.io/writing/webllm-chatbot-on-my-site/`
- **Suggested tags:** `webllm`, `webgpu`, `llm`, `javascript`, `ai`
- **Source of truth:** `src/content/writing/webllm-chatbot-on-my-site/index.md`. Update both if the
  post changes.
- The Mermaid diagram from the site version is replaced with a four-step list, because neither Medium
  nor dev.to renders Mermaid. If you want the diagram, export it from the site and upload it as an
  image where the list is.

### Images

Upload the four PNGs from `src/content/writing/webllm-chatbot-on-my-site/` wherever the
`[IMAGE n — …]` lines appear. They are placeholders because the platforms cannot serve the relative
`./chatbot-*.png` paths used by the site version.

| Marker | File | Alt text |
|:--|:--|:--|
| IMAGE 1 | `chatbot-button.png` | The home page with the chat icon in the bottom right corner. |
| IMAGE 2 | `chatbot-consent.png` | The start screen from the first version, which used the 1.5B model and said the download was 1 GB. |
| IMAGE 3 | `chatbot-answer.png` | The chatbot answering a question about my work, with links to the pages it used. |
| IMAGE 4 | `devtools-cache.png` | Chrome DevTools showing the cached 1.5B model files under webllm/model, from the first version. |

### Medium

1. Paste the body into a new story.
2. Replace each `[IMAGE n — …]` line by dragging the matching PNG in from the post folder. Medium
   uploads and hosts it.
3. In the story settings, open **Advanced** and set the **canonical link** to the URL above. This
   tells search engines the site is the original.
4. Medium may not convert every Markdown heading on paste. Check the two `##` headings and the code
   blocks before publishing.

### dev.to

Add this frontmatter above the body, then paste it into the dev.to editor (or use the API):

```yaml
---
title: I added a chatbot to this site that runs in your browser
description: How I built a small chatbot that answers questions about me and this site entirely in the browser, and how I cut the first download from 1 GB to 300 MB.
published: true
canonical_url: https://sozhan308.github.io/writing/webllm-chatbot-on-my-site/
tags: webllm, webgpu, llm, javascript
---
```

dev.to hosts images through its own uploader; upload the same four PNGs at the markers.

### Hashnode and others

Set the canonical URL in the post settings and upload the same images. If a platform has no canonical
setting, publish a short excerpt there with a link to the full post instead of the whole article.

## Keep it honest

The post says the 0.5B model can still guess when the site has no answer, and gives the "open to new
roles" example. Keep that paragraph in cross-posts; it is the part that makes the 300 MB trade-off
believable.

The **AI disclosure** is a blockquote at the end. Keep it in every cross-post; Medium and dev.to both
render blockquotes.
