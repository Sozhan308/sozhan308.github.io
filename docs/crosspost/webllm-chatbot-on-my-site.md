# I added a chatbot to this site that runs in your browser

I wanted a small chat icon on my homepage that could answer questions about me, my projects and my writing. The catch: I don't want a server, an API key or a bill for a personal site, so the model has to run in the reader's browser.

[IMAGE 1 — Home page with the chat icon in the bottom right corner. Upload `chatbot-button.png` here.]

## The idea

WebLLM runs an LLM inside the browser with WebGPU. The page downloads the model once, the browser caches it, and after that every answer comes from the reader's own GPU. Nothing typed into the chat goes to a server.

I didn't want the weights in my site's git history, so the site pulls them from Hugging Face at runtime. WebLLM only loads MLC-format models: split weight shards plus a compiled WebGPU `.wasm` for that exact model. A normal GGUF or safetensors file won't work, but the `mlc-ai` org already has plenty converted.

I started with Qwen2.5-1.5B-Instruct (q4f16_1): Apache-2.0, about 900 MB, small enough for most laptops with a GPU. It answered well, but the download was too slow. I later moved to the 0.5B version; that is near the end of this post. If the GPU doesn't support `shader-f16`, the code falls back to the `q4f32_1` build.

## Where the model comes from

I assumed I would have to write the download code. I don't. I pass a model id:

```ts
engine = await CreateWebWorkerMLCEngine(worker, modelId, {
  initProgressCallback: ({ progress, text }) => setStatus(text, { progress }),
});
```

WebLLM's built-in `prebuiltAppConfig` maps that id to the weights on Hugging Face and the compiled `.wasm` on `raw.githubusercontent.com`. The browser stores both in the Cache API, so the next visit starts from disk. I check that cache with `hasModelInCache` before showing the download button, and run the engine in a Web Worker so the page stays responsive.

My site had a rule: no third-party requests. A model download breaks it, so I made a deliberate exception. Opening the chat only checks for WebGPU; the download starts when you press **Start chat**, and the button says how big it is. If the model is already cached, the chat starts immediately. The first version said 1 GB; this one says 300 MB. I wrote an ADR for the exception instead of quietly breaking the old rule.

[IMAGE 2 — Start screen from the first version, which used the 1.5B model and said the download was 1 GB. Upload `chatbot-consent.png` here.]

## How it knows about me

The model knows nothing about me, so the answer has to come from the site. At build time, one Astro endpoint turns my profile and published pages into small chunks. In the browser, I rank those chunks against the question with BM25 and put the best few into the prompt.

The flow is:

1. `astro build` writes `/chat-knowledge.json` from my profile and published pages.
2. A question is ranked against those chunks with BM25.
3. The best chunks go into the prompt with a rule: answer only from this context.
4. The model answers, and the UI links the pages it used.

The prompt says: answer only from this context, and say you don't know if it isn't there. Under each answer I link the pages used.

That is 46 chunks, about 22 KB. Embeddings would mean a second model download, which isn't worth it at this size.

[IMAGE 3 — The chatbot answering a question about my work, with links to the pages it used. Upload `chatbot-answer.png` here.]

## What went wrong

**An old cache gave a nonsense answer.** Asked about my recent writing, the chat said it had "no access to external databases". Retrieval was fine; an older `chat-knowledge.json` was still cached in my tab. Now the chat re-checks that file every time it starts.

**A small model gets confused easily.** "What has he written?" doesn't contain the word "writing", so I added aliases. My first version applied them to the page text too, so "write files" in my stock screener started matching writing questions; now they apply only to the question. More detail in the overview also made the 1.5B invent things, so the overview is a plain dated list and I keep only chunks close to the best score. It still added `**bold**`, so I strip that before showing the text.

[IMAGE 4 — Chrome DevTools showing the cached 1.5B model files under webllm/model, from the first version. Upload `devtools-cache.png` here.]

## Cutting the download from 1 GB to 300 MB

The 1.5B model was good, but 1 GB before the first question is a lot. I tried the smaller MLC models with the same prompt and chunks.

SmolLM2-360M (~200 MB) was the smallest plausible option. Asked about something the site doesn't cover, it invented a football team. Saving another 100 MB wasn't worth that.

Qwen3-0.6B (~350 MB) was better at saying "I don't know", but kept choosing the wrong item as my latest note and ignored the "newest first" order.

Qwen2.5-0.5B-Instruct (q4f16_1) uses the same tokenizer and chat template as the 1.5B, and got the questions I care about right. At about 300 MB, that is the one I kept.

Two strings changed in `CHAT` in `src/site.config.ts`:

```ts
model: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC',
fallbackModel: 'Qwen2.5-0.5B-Instruct-q4f32_1-MLC',
```

Three small fixes followed:

- **Greedy decoding.** At temperature 0.2 the 0.5B gave different answers to "what is his latest note?" on different runs. At 0 it is consistent; for a factual Q&A there is no reason to sample.
- **A stricter prompt.** Say "I don't know" when the answer isn't in the profile or context, and use he/his. The second part fixed an answer that called me "she".
- **A missing synonym.** "What does he write about?" never matched the writing overview because write and writes weren't aliased. Adding write fixed it, and I changed the suggested question to "What has he written recently?".

The result is 300 MB instead of 1 GB: about five minutes at 1 MB/s instead of fifteen. The trade is real. The 0.5B is blunter and can still guess: asked whether I am open to new roles, it said no, which is not in the content. The 1.5B was better at refusing. If the download is not a problem, the 1.5B is the better model.

## Does it work now?

Yes, for questions the site can answer. The 0.5B model answered these correctly: who I am, what projects I built, what I wrote recently, my latest note, and how to contact me. For something it can't know (my favourite football team) it says it doesn't know.

It is still a 0.5B model, so it can make mistakes. It needs WebGPU (recent Chrome, Edge or Safari on desktop); elsewhere the chat explains that and the rest of the site works as normal.

## What I would try next

- the 1.5B model again, if quality matters more than a 300 MB download
- a relevance floor or reranker, because "open to new roles" matched "open source" and "workflow"
- embeddings, only if the site grows to a few hundred chunks

The code is in the [site repo](https://github.com/Sozhan308/sozhan308.github.io). The main files are `src/scripts/chatbot.ts`, `src/pages/chat-knowledge.json.ts` and `src/lib/chat-retrieval.ts`.

> **AI disclosure:** I used GitHub Copilot for most of the code and an AI assistant to edit this post.

---

*Originally published at [sozhan308.github.io](https://sozhan308.github.io/writing/webllm-chatbot-on-my-site/).*
