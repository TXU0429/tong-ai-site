// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import { defineConfig, fontProviders } from 'astro/config';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';

// SITE_URL 和 BASE_PATH 由 GitHub Actions 部署时自动注入（见 .github/workflows/deploy.yml）。
// 本地开发时使用默认值即可。
export default defineConfig({
	site: process.env.SITE_URL || 'https://example.com',
	base: process.env.BASE_PATH || '/',
	integrations: [mdx(), sitemap()],
	// 用 unified 处理 Markdown，以便用 remark-math + rehype-katex 渲染数学公式（$...$ 和 $$...$$）。
	markdown: {
		processor: unified({
			remarkPlugins: [remarkMath],
			rehypePlugins: [rehypeKatex],
		}),
	},
	fonts: [
		{
			provider: fontProviders.local(),
			name: 'Atkinson',
			cssVariable: '--font-atkinson',
			fallbacks: ['PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'sans-serif'],
			options: {
				variants: [
					{
						src: ['./src/assets/fonts/atkinson-regular.woff'],
						weight: 400,
						style: 'normal',
						display: 'swap',
					},
					{
						src: ['./src/assets/fonts/atkinson-bold.woff'],
						weight: 700,
						style: 'normal',
						display: 'swap',
					},
				],
			},
		},
	],
});
