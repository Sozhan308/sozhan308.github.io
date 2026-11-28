---
title: I added a chatbot to this site that runs in your browser
description: How I used WebLLM and an MLC model from Hugging Face to build a small chatbot that answers questions about me and this site, with no server, and what went wrong on the way.
pubDate: 2026-11-28
tags: [webllm, llm, webgpu, astro]
draft: true
---

I wanted a small chat icon on my homepage that can answer questions about me, my projects and my writing. The catch: I don't want a server, an API key or a bill for a personal site. So the model has to run in the reader's browser.

I did this together with Copilot chat in VS Code, one prompt at a time. This post is the whole thing, including the parts that didn't work the first time.

<!--
SCREENSHOT 1: chatbot-button.png
Homepage with the floating chat icon in the bottom right corner.
Uncomment the line below after you add the file next to this post.
![The home page with the chat icon in the bottom right corner.](./chatbot-button.png)
-->

## The idea

[WebLLM](https://github.com/mlc-ai/web-llm) runs an LLM fully inside the browser using WebGPU. The page downloads the model once, the browser caches it, and after that every question is answered on the reader's own GPU. Nothing I type or anyone else types goes to a server.

I already had a WebLLM workshop repo on my machine (duck-norris) that I used as a reference for the API. That repo keeps the model files inside the repo itself. I didn't want a 1 GB model in my site's git history, so I decided to pull the model from Hugging Face at runtime instead.

## Only MLC models work

My first guess was that WebLLM can't just load any model, only the MLC ones. That turned out to be right. WebLLM needs a model that was converted to the MLC format: the weights split into shards, plus a compiled WebGPU library (a `.wasm` file) for that exact model. A normal GGUF or safetensors file won't load.

The good part is that the `mlc-ai` org on Hugging Face already has a lot of models converted. I picked **Qwen2.5-1.5B-Instruct (q4f16_1)**:

- Apache-2.0 licence
- around 1 GB download
- small enough that most laptops with a GPU can run it

If the GPU doesn't support `shader-f16`, the code falls back to the `q4f32_1` version of the same model.

## Where the model is actually pulled from

I assumed I would have to write the download code myself. I don't. I only pass a model id:

```ts
engine = await CreateWebWorkerMLCEngine(worker, modelId, {
  initProgressCallback: ({ progress, text }) => setStatus(text, { progress }),
});
```

WebLLM has a built-in list of models (`prebuiltAppConfig`), and the entry for my model points to two places:

- the weights: `https://huggingface.co/mlc-ai/Qwen2.5-1.5B-Instruct-q4f16_1-MLC`
- the compiled library: a `.wasm` file under `raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs`

It stores the files in the browser's Cache API, so the second visit doesn't download anything. That is also how I check if the model is already there:

```ts
const { hasModelInCache } = await import('@mlc-ai/web-llm');
if (await hasModelInCache(modelId).catch(() => false)) {
  void load();
}
```

I also run the engine inside a Web Worker, so the page doesn't freeze while the model loads.

## It only downloads when you ask

My site had a rule: no third-party requests. A 1 GB download from Hugging Face breaks that rule, so I changed it in a careful way. Opening the chat only checks if your browser has WebGPU. The model download starts only after you press **Start chat**, and the button says how big it is. If it's already cached from an earlier visit, it just starts.

I wrote a new ADR for this exception instead of quietly breaking the old one.

<!--
SCREENSHOT 2: chatbot-consent.png
The chat panel before starting, showing the "Start chat (1 GB download)" button.
![The chat panel asking to start, with the 1 GB download button.](./chatbot-consent.png)

SCREENSHOT 3: chatbot-download.png
The progress text while downloading, like "Fetching param cache[17/30]...".
![Download progress while the model is being fetched.](./chatbot-download.png)
-->

## How it knows about me

The model knows nothing about me, so the answer has to come from the site content. The flow is:

```mermaid
flowchart TB
  build["astro build"] --> json["chat-knowledge.json<br/>(profile + content chunks)"]
  q["Reader asks a question"] --> rank["Keyword ranking (BM25)<br/>picks the best chunks"]
  json --> rank
  rank --> prompt["System prompt + chunks<br/>+ last few messages"]
  prompt --> model["Qwen2.5 1.5B<br/>(in the browser)"]
  model --> answer["Answer + links to the pages used"]
```

At build time, one Astro endpoint reads my profile data, projects, writing, notes, and the Now and Uses pages, and cuts them into small chunks. Right now that is around 45 chunks, about 21 KB. Drafts and hidden TODO comments are not included.

In the browser, I rank the chunks against the question with plain BM25 and put the best few into the prompt, with a rule: answer only from this context, and say you don't know if it isn't there. Under the answer, I show links to the pages that were used.

I thought about embeddings and IndexedDB for semantic search. For about 45 chunks, I feel it is too much: a second model to download for very little gain. I'll revisit it if the site grows.

<!--
SCREENSHOT 4: chatbot-answer.png
A real answer, for example for "What projects has he built?", with the "Related:" links visible.
![The chatbot answering a question about my projects with links to the related pages.](./chatbot-answer.png)
-->

## What went wrong

**The download is slow.** On my connection it ran at roughly 1 MB/s, so the first load took a while. I can't fix that, it is the price of a 1 GB model. This is why the button tells you the size before anything starts.

**"I don't have access to external databases."** I asked it about my recent writing and it gave me this answer, which makes no sense for a site chatbot. The retrieval was fine with the new build. The real reason was an older `chat-knowledge.json` still cached in my open tab, from before I added a "writing overview" chunk. Now the browser re-checks that file every time the chat starts.

**My synonym fix made it worse.** Someone asking "what has he written" never uses the word "writing", so I added small aliases (written, wrote, blog, post become writing). My first version applied them to the page text as well, and then "write files" in my stock screener project started matching writing questions. The answer turned into a mix of the stock screener and nothing useful. The fix was to apply the aliases only to the question.

**A small model gets confused easily.** When I added more detail to the overview chunk, the 1.5B model started inventing things. Keeping only chunks that score close to the best one, and keeping the overview as a plain dated list, gave much better answers. It also kept putting `**bold**` in the replies even though I asked for plain text, so I strip that before showing it.

<!--
SCREENSHOT 5 (optional, but I think it makes the post honest): chatbot-fail.png
The bad answer, "I don't have access to external databases...".
![A bad answer from an earlier version: the chatbot saying it has no access to external databases.](./chatbot-fail.png)

SCREENSHOT 6 (optional): devtools-cache.png
Chrome DevTools, Application tab, Cache storage, showing the webllm/model cache.
![Chrome DevTools showing the cached model files under webllm/model.](./devtools-cache.png)
-->

## Does it work now?

Yes. With the model cached, these all answered correctly in my browser: what projects I built, what I wrote about, which is my latest note. For a question it can't know (my favourite football team) it says it doesn't have that information, which is what I wanted.

It is still a 1.5B model, so it can make mistakes, and the chat says so in its first message. It also needs a browser with WebGPU (recent Chrome, Edge or Safari on a laptop or desktop). On anything else, the chat explains that and the rest of the site works as normal.

## What I would try next

- a slightly bigger model for better answers, if the download size is acceptable
- embeddings, only if the site grows to a few hundred chunks
- more questions to test with, because I only tried a handful

The code is in the [site repo](https://github.com/Sozhan308/sozhan308.github.io). The main files are `src/scripts/chatbot.ts`, `src/pages/chat-knowledge.json.ts` and `src/lib/chat-retrieval.ts`.
