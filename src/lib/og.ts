import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import { SITE } from '../site.config';

// Build-time social preview images (1200×630). Fonts and photo are read from the repo,
// so rendering needs no network access.
const ROOT = process.cwd();
const WIDTH = 1200;
const HEIGHT = 630;
const COLORS = { bg: '#0f1216', fg: '#e4e8ee', muted: '#9aa3ae', accent: '#8ea4ff', line: '#262c34' };

let assets: Promise<{ regular: Buffer; bold: Buffer; avatar: string }> | undefined;

function loadAssets() {
	assets ??= Promise.all([
		readFile(join(ROOT, 'src/assets/fonts/inter-400.woff')),
		readFile(join(ROOT, 'src/assets/fonts/inter-700.woff')),
		sharp(join(ROOT, 'src/assets/images/profile.jpg')).resize(128, 128).jpeg().toBuffer(),
	]).then(([regular, bold, avatar]) => ({
		regular,
		bold,
		avatar: `data:image/jpeg;base64,${avatar.toString('base64')}`,
	}));
	return assets;
}

type Node = { type: string; props: Record<string, unknown> };
const el = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}): Node => ({
	type,
	props: { style, children, ...extra },
});

function truncate(text: string, max: number): string {
	return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

export interface OgImageOptions {
	title: string;
	subtitle?: string;
	/** Small label above the title, e.g. "Writing". */
	kicker?: string;
}

export async function renderOgImage({ title, subtitle, kicker }: OgImageOptions): Promise<Uint8Array> {
	const { regular, bold, avatar } = await loadAssets();
	const titleSize = title.length > 60 ? 56 : 68;
	// Satori sizes flex children to their content, so text needs an explicit width to wrap.
	const contentWidth = WIDTH - 2 * 72;

	const tree = el(
		'div',
		{
			width: WIDTH,
			height: HEIGHT,
			// Satori defaults to content-box, which would push the footer off the canvas.
			boxSizing: 'border-box',
			display: 'flex',
			flexDirection: 'column',
			background: COLORS.bg,
			color: COLORS.fg,
			padding: '56px 72px 48px',
			borderTop: `12px solid ${COLORS.accent}`,
			fontFamily: 'Inter',
		},
		[
			el('div', { display: 'flex', flexDirection: 'column', width: contentWidth }, [
				el(
					'div',
					{ display: 'flex', fontSize: 24, color: COLORS.accent, letterSpacing: 3, textTransform: 'uppercase' },
					kicker ?? 'sozhan308.github.io',
				),
				el(
					'div',
					{ display: 'flex', width: contentWidth, marginTop: 24, fontSize: titleSize, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1 },
					truncate(title, 90),
				),
				subtitle
					? el(
							'div',
							{ display: 'flex', width: contentWidth, marginTop: 28, fontSize: 30, lineHeight: 1.4, color: COLORS.muted },
							truncate(subtitle, 140),
						)
					: el('div', { display: 'flex' }),
			]),
			el('div', { display: 'flex', alignItems: 'center', width: contentWidth, marginTop: 'auto', borderTop: `2px solid ${COLORS.line}`, paddingTop: 24 }, [
				el('img', { width: 56, height: 56, borderRadius: 28, objectFit: 'cover' }, undefined, {
					src: avatar,
					width: 56,
					height: 56,
				}),
				el('div', { display: 'flex', marginLeft: 18, fontSize: 28, fontWeight: 700 }, SITE.name),
				el('div', { display: 'flex', marginLeft: 'auto', fontSize: 24, color: COLORS.muted }, 'sozhan308.github.io'),
			]),
		],
	);

	const svg = await satori(tree as Parameters<typeof satori>[0], {
		width: WIDTH,
		height: HEIGHT,
		fonts: [
			{ name: 'Inter', data: regular, weight: 400, style: 'normal' },
			{ name: 'Inter', data: bold, weight: 700, style: 'normal' },
		],
	});
	return new Uint8Array(await sharp(Buffer.from(svg)).png().toBuffer());
}
