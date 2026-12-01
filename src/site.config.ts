// Single source of truth for identity, navigation and profile data used across pages.

export const SITE = {
	name: 'Sozhan Natarajan',
	title: 'Sozhan Natarajan · Agentic AI and platform engineering',
	role: 'Senior Engineer, Gen AI',
	company: 'Bosch Global Software Technologies',
	location: 'Puducherry, India',
	tagline:
		'I build production-grade agentic AI systems, and the platform and DevOps foundations they run on.',
	description:
		'Sozhan Natarajan builds production-grade agentic AI systems and the platform and DevOps foundations they run on. Writing on LLM engineering, agents, Kubernetes and CI/CD.',
	email: 'sozhan308@gmail.com',
	repo: 'https://github.com/Sozhan308/sozhan308.github.io',
	twitterHandle: '@sozhan308',
	locale: 'en_US',
} as const;

export const NAV = [
	{ href: '/projects/', label: 'Projects' },
	{ href: '/writing/', label: 'Writing' },
	{ href: '/notes/', label: 'Notes' },
	{ href: '/about/', label: 'About' },
] as const;

export const SOCIALS = [
	{ label: 'GitHub', href: 'https://github.com/Sozhan308' },
	{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/sozhan-natarajan/' },
	{ label: 'X', href: 'https://x.com/sozhan308' },
	{ label: 'Bluesky', href: 'https://bsky.app/profile/sozhannatarajan.bsky.social' },
] as const;

export interface Role {
	title: string;
	period?: string;
	summary: string;
}

export interface Experience {
	company: string;
	location?: string;
	period: string;
	roles: Role[];
}

export const EXPERIENCE: Experience[] = [
	{
		company: 'Bosch Global Software Technologies',
		period: 'Oct 2021 – present',
		roles: [
			{
				title: 'Senior Engineer, Gen AI',
				summary:
					'Build agentic AI and LLM-powered applications, with a focus on reliability, evaluation and observability.',
			},
			{
				title: 'DevOps Engineer',
				summary:
					'Designed and ran CI/CD pipelines with Jenkins and GitHub Actions, operated containerised microservices on Kubernetes, automated infrastructure with Terraform and Ansible, and built monitoring with Prometheus and Grafana.',
			},
		],
	},
	{
		company: 'Tata Consultancy Services',
		period: 'Jun 2018 – Oct 2021',
		roles: [
			{
				title: 'Software Engineer',
				summary:
					'Built and maintained enterprise Java and Spring applications, introduced automated testing, and contributed to continuous integration and build automation.',
			},
		],
	},
];

export const SKILLS: { area: string; items: string[] }[] = [
	{
		area: 'Agentic AI and LLM apps',
		items: ['Python', 'FastAPI', 'LangChain', 'LangGraph', 'MCP', 'Tool calling', 'Structured outputs'],
	},
	{
		area: 'Retrieval',
		items: ['RAG', 'Agentic RAG', 'Embeddings', 'Vector and hybrid search', 'Reranking'],
	},
	{
		area: 'Platform and DevOps',
		items: ['Kubernetes', 'Docker', 'Helm', 'Terraform', 'Ansible', 'Vault', 'GitHub Actions', 'Jenkins'],
	},
	{ area: 'Cloud and observability', items: ['AWS', 'Azure', 'Prometheus', 'Grafana', 'ELK stack'] },
];

export const CERTIFICATIONS = [
	{ name: 'Certified Kubernetes Administrator (CKA)', issuer: 'Cloud Native Computing Foundation', year: 2025 },
];

export const EDUCATION = [{ degree: "Bachelor's degree in Computer Science" }];

// Merged upstream pull requests. Newest first.
export const CONTRIBUTIONS = [
	{
		repo: 'Abhinivesh2729/Thinai',
		url: 'https://github.com/Abhinivesh2729/Thinai/pull/9',
		summary: 'Fixed the clone URL in the documentation',
		year: 2026,
	},
	{
		repo: 'lvps/389ds-server',
		url: 'https://github.com/lvps/389ds-server/pull/71',
		summary: 'Fixed Ansible Lint and Molecule tests in CI',
		year: 2025,
	},
	{
		repo: 'NCAR/tuv-x',
		url: 'https://github.com/NCAR/tuv-x/pull/125',
		summary: 'Added a workflow that closes stale issues',
		year: 2025,
	},
	{
		repo: 'pandoc/dockerfiles',
		url: 'https://github.com/pandoc/dockerfiles/pull/260',
		summary: 'Automated image builds triggered by freeze-file changes',
		year: 2025,
	},
	{
		repo: 'tetsuo-ai/AgenC',
		url: 'https://github.com/tetsuo-ai/AgenC/pull/15',
		summary: 'Made `make clean` remove build artefacts',
		year: 2025,
	},
	{
		repo: 'BuildCLI/BuildCLI',
		url: 'https://github.com/BuildCLI/BuildCLI/pull/209',
		summary: 'Added a workflow requiring external PRs to target the develop branch',
		year: 2025,
	},
	{
		repo: 'vllm-project/production-stack',
		url: 'https://github.com/vllm-project/production-stack/pull/94',
		summary: 'Added GitHub Actions CI workflows for the router',
		year: 2025,
	},
] as const;

// On-device chatbot on the home page. WebLLM runs the model in the reader's browser via WebGPU; weights
// are fetched from Hugging Face (mlc-ai) only after the reader asks to start the chat.
export const CHAT = {
	// Apache-2.0, about 300 MB at 4-bit. Needs the WebGPU "shader-f16" feature.
	model: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC',
	// Same model with 32-bit activations, for GPUs without "shader-f16".
	fallbackModel: 'Qwen2.5-0.5B-Instruct-q4f32_1-MLC',
	modelName: 'Qwen2.5 0.5B',
	downloadSize: '300 MB',
	suggestions: ['Who is Sozhan?', 'What projects has he built?', 'What has he written recently?', 'How can I contact him?'],
} as const;
