// @ts-check
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import expressiveCode from 'astro-expressive-code';
import mermaid from 'astro-mermaid';
import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
	site: 'https://sozhan308.github.io',
	trailingSlash: 'ignore',
	// Astro 7 defaults to JSX-style whitespace ('jsx'), which drops the space between text and an
	// element on the next line ("© 2026Name"). HTML-style collapsing keeps templates readable.
	compressHTML: true,
	integrations: [
		// Order matters: mermaid must transform ```mermaid blocks before Expressive Code
		// highlights code blocks, and both must run before MDX.
		mermaid({
			autoTheme: true,
			enableLog: false,
			// Render diagrams at natural size (the container scrolls) instead of shrinking labels to fit.
			mermaidConfig: {
				flowchart: { useMaxWidth: false },
				// Narrower actors so typical 4-participant diagrams fit the 728px article column.
				sequence: { useMaxWidth: false, width: 100, actorMargin: 28 },
			},
		}),
		expressiveCode({
			themes: ['github-light', 'github-dark'],
			// Follow the site's own theme toggle (html[data-theme]) instead of the OS setting.
			useDarkModeMediaQuery: false,
			themeCssSelector: (theme) => `[data-theme='${theme.type}']`,
			styleOverrides: {
				codeFontFamily: 'var(--font-mono)',
				borderRadius: '0.5rem',
			},
		}),
		mdx(),
		sitemap({ filter: (page) => !page.endsWith('/search/') }),
	],
	vite: {
		plugins: [tailwindcss()],
		build: {
			// Mermaid's diagram engines and WebLLM (home-page chatbot, opened on demand) are large but lazy-loaded.
			chunkSizeWarningLimit: 7000,
		},
	},
	fonts: [
		{
			provider: fontProviders.local(),
			name: 'Inter',
			cssVariable: '--font-inter',
			fallbacks: ['system-ui', 'sans-serif'],
			options: {
				variants: [
					{
						src: ['./src/assets/fonts/inter-variable.woff2'],
						weight: '100 900',
						style: 'normal',
						display: 'swap',
					},
				],
			},
		},
		{
			provider: fontProviders.local(),
			name: 'Newsreader',
			cssVariable: '--font-newsreader',
			fallbacks: ['Georgia', 'serif'],
			options: {
				variants: [
					{
						src: ['./src/assets/fonts/newsreader-variable.woff2'],
						weight: '200 800',
						style: 'normal',
						display: 'swap',
					},
					{
						src: ['./src/assets/fonts/newsreader-italic-variable.woff2'],
						weight: '200 800',
						style: 'italic',
						display: 'swap',
					},
				],
			},
		},
		{
			provider: fontProviders.local(),
			name: 'JetBrains Mono',
			cssVariable: '--font-jetbrains-mono',
			fallbacks: ['ui-monospace', 'monospace'],
			options: {
				variants: [
					{
						src: ['./src/assets/fonts/jetbrains-mono-400.woff2'],
						weight: 400,
						style: 'normal',
						display: 'swap',
					},
				],
			},
		},
	],
});
