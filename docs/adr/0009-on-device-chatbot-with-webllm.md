# ADR-0009: On-device home-page chatbot with WebLLM

- **Status:** Accepted, 2026-11-28. Model changed to a smaller build on 2026-12-01. Narrows [ADR-0007](0007-no-comments-analytics-or-third-party-scripts.md) for this one feature.

## Context

Readers should be able to ask questions about me, my projects and my writing without reading every page. A hosted LLM API would need a server, a secret and a bill, and would send readers' questions to a third party. [WebLLM](https://github.com/mlc-ai/web-llm) runs the model in the reader's browser through WebGPU instead. The duck-norris workshop repository (a local project) was the reference for the API shape.

## Decision

- A floating chat button on the **home page only** opens a small dialog. See `src/components/Chatbot.astro` and `src/scripts/chatbot.ts`.
- **Model:** `Qwen2.5-0.5B-Instruct-q4f16_1-MLC` (Apache-2.0, about 300 MB), with the `q4f32_1` build as fallback for GPUs without `shader-f16`. Configured in `CHAT` in `src/site.config.ts`.
  - This replaced the original `Qwen2.5-1.5B-Instruct-q4f16_1-MLC` (about 900 MB) because the first download was too slow. The 0.5B is blunter and refuses unknown questions less reliably, so answers use greedy decoding and a stricter prompt; the post documents the trade-off.
  - WebLLM only runs **MLC-format** models (quantized weight shards plus a compiled WebGPU `.wasm`). Any other model must be MLC-converted, or added through a custom `appConfig`.
  - Weights are **pulled from Hugging Face** (`mlc-ai/...-MLC`) at runtime and cached by the browser. They are not stored in this repository.
- **Grounding:** `src/pages/chat-knowledge.json.ts` builds `/chat-knowledge.json` at build time from `site.config.ts`, published projects, writing and notes, and the Now and Uses pages. The browser ranks chunks with BM25 (`src/lib/chat-retrieval.ts`) and puts the best few in the prompt. No embedding model is needed. The prompt tells the model to answer only from that context, and the UI lists the pages it used.
  - **Standalone turns:** each question is answered with only the system prompt and that question; earlier turns are not replayed to the model. Replaying a 0.5B model's own prior answers let it continue invented content, and the growing prompt made retrieval and answers less reliable. The visible chat log is kept, but every question retrieves fresh context.
  - **No-match guard:** if BM25 returns no relevant chunks, the model is not called and a fixed "couldn't find that" reply is shown. Facts are only generated when there is matching site content to ground them.
  - **Direct list answers:** questions asking what Sozhan has written or built are answered from a `catalog` of published entry titles, links, dates and descriptions in `/chat-knowledge.json`, without calling the model. Topic questions ("what does he write about?") still use retrieval.
  - **Prompt:** explicitly forbids inventing article, project or item titles, and requires list questions to use only exact titles present in the context.
- **Consent:** nothing is requested until the reader presses "Start chat". Opening the dialog loads the WebLLM library (a lazy chunk, about 6 MB) and checks WebGPU support. The model download, the only third-party request, starts on the button press, or immediately if the weights are already cached.
- The engine runs in a Web Worker (`src/scripts/chat-worker.ts`) so the page stays responsive.

## Consequences

- Still no server, cookies or analytics, and no question leaves the device. When the reader starts the chat, their browser contacts `huggingface.co` for the weights and `raw.githubusercontent.com` for the compiled model library.
- Needs a WebGPU browser (recent Chrome, Edge or Safari on desktop). Elsewhere the dialog explains this and the rest of the site is unaffected.
- A 0.5B model can still get things wrong, especially on questions the site does not answer. The prompt, the greeting and the cited pages are there to limit that.
- Updating content updates the chatbot on the next build; there is nothing to retrain.

## Alternatives considered

- **Hosted API (OpenAI, Groq, ...):** needs a server or an exposed key, costs money and sends questions to a third party.
- **Bundling the weights in the repo or on Pages:** several hundred MB per model, over the Pages size guidance, and it bloats git history. The duck-norris repo does this for offline workshops; here it is not worth it.
- **transformers.js (ONNX):** accepts more model formats, but WebLLM's WebGPU kernels are faster for chat-sized models.
- **Embedding-based retrieval:** a second model download for a corpus of a few dozen chunks. Keyword ranking is enough.
