// Home-page chatbot. Nothing is downloaded until the reader presses "Start chat": the WebLLM library, the
// model weights (from Hugging Face) and the GPU all stay unused otherwise. Answers are generated in the
// reader's browser from this site's own content (/chat-knowledge.json); no conversation leaves the device.
import type { MLCEngineInterface } from '@mlc-ai/web-llm';
import type { KnowledgeChunk } from '../lib/chat-knowledge';
import { buildMessages, catalogAnswer, noAnswer, rankChunks, sourcesOf, type Catalog } from '../lib/chat-retrieval';

interface Config {
	siteName: string;
	model: string;
	fallbackModel: string;
	modelName: string;
	downloadSize: string;
}

interface Knowledge {
	profile: string;
	chunks: KnowledgeChunk[];
	catalog?: Catalog;
}

interface GpuAdapter {
	features: Set<string>;
}

type State = 'idle' | 'loading' | 'ready' | 'unsupported';

const root = document.querySelector<HTMLElement>('[data-chatbot]');

if (root) {
	const config = JSON.parse(root.dataset.config ?? '{}') as Config;
	const part = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-chat-${name}]`)!;
	const toggle = part<HTMLButtonElement>('toggle');
	const panel = part<HTMLElement>('panel');
	const log = part<HTMLElement>('log');
	const setup = part<HTMLElement>('setup');
	const status = part<HTMLElement>('status');
	const progress = part<HTMLProgressElement>('progress');
	const start = part<HTMLButtonElement>('start');
	const form = part<HTMLFormElement>('form');
	const input = part<HTMLInputElement>('input');
	const send = part<HTMLButtonElement>('send');
	const stop = part<HTMLButtonElement>('stop');
	const reset = part<HTMLButtonElement>('reset');
	const close = part<HTMLButtonElement>('close');
	const suggestionBar = part<HTMLElement>('suggestions');
	const suggestions = root.querySelectorAll<HTMLButtonElement>('[data-chat-suggestion]');

	let state: State = 'idle';
	let prepared = false;
	let engine: MLCEngineInterface | undefined;
	let knowledge: Knowledge | undefined;
	let hasAsked = false;
	let generating = false;
	let modelId = config.model;

	const bubble = 'max-w-[90%] rounded-lg px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap';
	const bubbleClass = {
		user: `${bubble} bg-accent text-bg ml-auto`,
		assistant: `${bubble} bg-surface border-line border`,
	};

	// The bubbles render plain text, so drop the Markdown emphasis small models add despite the prompt.
	const plain = (text: string) => text.replace(/\*\*|__/g, '').trim();

	function addMessage(role: 'user' | 'assistant', text = ''): HTMLElement {
		const el = document.createElement('div');
		el.className = bubbleClass[role];
		el.textContent = text;
		log.append(el);
		log.scrollTop = log.scrollHeight;
		return el;
	}

	function addSources(after: HTMLElement, sources: { title: string; url: string }[]) {
		if (!sources.length) return;
		const list = document.createElement('p');
		list.className = 'text-muted -mt-1 text-xs';
		list.append('Related: ');
		sources.forEach(({ title, url }, i) => {
			if (i) list.append(' · ');
			const link = document.createElement('a');
			link.href = url;
			link.textContent = title;
			link.className = 'text-accent hover:underline';
			list.append(link);
		});
		after.after(list);
	}

	function syncControls() {
		const ready = state === 'ready';
		input.disabled = !ready || generating;
		send.hidden = generating;
		send.disabled = !ready;
		stop.hidden = !generating;
		setup.hidden = ready;
		input.placeholder = ready ? 'Ask about projects, writing, experience…' : 'Start the chat to ask a question';
		suggestionBar.hidden = !ready || generating || hasAsked;
	}

	function setStatus(text: string, options: { progress?: number; showStart?: boolean; startLabel?: string } = {}) {
		status.textContent = text;
		progress.hidden = options.progress === undefined;
		if (options.progress !== undefined) progress.value = options.progress;
		start.hidden = !options.showStart;
		if (options.startLabel) start.textContent = options.startLabel;
	}

	async function detectModel(): Promise<boolean> {
		const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<GpuAdapter | null> } }).gpu;
		const adapter = gpu ? await gpu.requestAdapter().catch(() => null) : null;
		if (!adapter) return false;
		if (!adapter.features.has('shader-f16')) modelId = config.fallbackModel;
		return true;
	}

	// First open: check browser support and whether the weights are already cached from an earlier visit.
	async function prepare() {
		if (prepared) return;
		prepared = true;
		setStatus('Checking your browser…');
		if (!(await detectModel())) {
			state = 'unsupported';
			setStatus(
				'This chat runs the model on your GPU with WebGPU, which this browser or device does not offer. Try a recent Chrome, Edge or Safari on a desktop or laptop. Everything else on the site works as usual.',
			);
			syncControls();
			return;
		}
		const { hasModelInCache } = await import('@mlc-ai/web-llm');
		if (await hasModelInCache(modelId).catch(() => false)) {
			void load();
			return;
		}
		setStatus(
			`Runs a small open model (${config.modelName}) in your browser, so your questions stay on your device. The first start downloads about ${config.downloadSize} from Hugging Face; it is cached for later visits.`,
			{ showStart: true, startLabel: `Start chat (${config.downloadSize} download)` },
		);
		syncControls();
	}

	async function load() {
		if (state === 'loading' || state === 'ready') return;
		state = 'loading';
		let worker: Worker | undefined;
		setStatus('Preparing…', { progress: 0 });
		syncControls();
		try {
			const [{ CreateWebWorkerMLCEngine }, loadedKnowledge] = await Promise.all([
				import('@mlc-ai/web-llm'),
				fetch('/chat-knowledge.json', { cache: 'no-cache' }).then((response) => {
					if (!response.ok) throw new Error(`Could not load site content (${response.status}).`);
					return response.json() as Promise<Knowledge>;
				}),
			]);
			knowledge = loadedKnowledge;
			worker = new Worker(new URL('./chat-worker.ts', import.meta.url), { type: 'module' });
			engine = await CreateWebWorkerMLCEngine(worker, modelId, {
				initProgressCallback: ({ progress: fraction, text }) => setStatus(text, { progress: fraction }),
			});
			state = 'ready';
			setStatus('Ready');
			syncControls();
			input.focus();
		} catch (error) {
			worker?.terminate();
			state = 'idle';
			setStatus(`Could not start the model: ${error instanceof Error ? error.message : String(error)}`, {
				showStart: true,
				startLabel: 'Try again',
			});
			syncControls();
		}
	}

	async function ask(question: string) {
		if (!engine || !knowledge || generating || !question.trim()) return;
		generating = true;
		hasAsked = true;
		syncControls();
		addMessage('user', question);
		// Every question is answered on its own. Sending earlier turns back to a 0.5B model lets it
		// continue its own earlier (possibly invented) answer, and bloats the prompt.
		const direct = knowledge.catalog ? catalogAnswer(question, knowledge.catalog, config.siteName) : undefined;
		if (direct) {
			const bubbleEl = addMessage('assistant', direct.text);
			addSources(bubbleEl, direct.sources);
			generating = false;
			syncControls();
			input.focus();
			return;
		}
		const hits = rankChunks(question, knowledge.chunks);
		if (!hits.length) {
			addMessage('assistant', noAnswer(config.siteName));
			generating = false;
			syncControls();
			input.focus();
			return;
		}
		const answer = addMessage('assistant', '…');
		let reply = '';
		try {
			const stream = await engine.chat.completions.create({
				messages: buildMessages(knowledge.profile, hits, question, config.siteName),
				stream: true,
				// Greedy decoding: this is a factual Q&A over fixed context, and a 0.5B model got
				// inconsistent (and occasionally invented) answers with sampling turned on.
				temperature: 0,
				max_tokens: 350,
			});
			for await (const chunk of stream) {
				reply += chunk.choices[0]?.delta?.content ?? '';
				answer.textContent = plain(reply);
				log.scrollTop = log.scrollHeight;
			}
			answer.textContent = plain(reply) || 'I could not come up with an answer to that.';
			addSources(answer, sourcesOf(hits));
		} catch (error) {
			answer.textContent = plain(reply) || `Something went wrong: ${error instanceof Error ? error.message : String(error)}`;
		} finally {
			generating = false;
			syncControls();
			if (state === 'ready') input.focus();
		}
	}

	function open() {
		panel.hidden = false;
		toggle.setAttribute('aria-expanded', 'true');
		toggle.hidden = true;
		close.focus();
		void prepare().then(() => (!input.disabled ? input : !start.hidden ? start : close).focus());
	}

	function dismiss() {
		panel.hidden = true;
		toggle.hidden = false;
		toggle.setAttribute('aria-expanded', 'false');
		toggle.focus();
	}

	toggle.addEventListener('click', open);
	close.addEventListener('click', dismiss);
	panel.addEventListener('keydown', (event) => {
		if (event.key === 'Escape') dismiss();
	});
	start.addEventListener('click', () => void load());
	stop.addEventListener('click', () => void engine?.interruptGenerate());
	reset.addEventListener('click', () => {
		void engine?.interruptGenerate();
		hasAsked = false;
		// The first child is the static greeting.
		[...log.children].slice(1).forEach((el) => el.remove());
		syncControls();
	});
	form.addEventListener('submit', (event) => {
		event.preventDefault();
		const question = input.value.trim();
		if (!question || state !== 'ready') return;
		input.value = '';
		void ask(question);
	});
	suggestions.forEach((button) =>
		button.addEventListener('click', () => {
			const question = button.textContent?.trim() ?? '';
			if (state === 'ready') void ask(question);
		}),
	);

	syncControls();
}
