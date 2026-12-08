// 全站配置：改这里就能改网站名称、作者和左侧目录结构。

export const SITE_TITLE = '我的 AI 学习笔记';
export const SITE_DESCRIPTION = '记录我学习人工智能的过程。';
export const AUTHOR = '你的名字';
export const GITHUB_URL = 'https://github.com/';

// 划词留言功能用的 Supabase 配置（anon key 是公开的，RLS 会保护数据）。
// 先填占位符，等你在 Supabase 建好项目后，把下面两行换成真实值。
export const SUPABASE_URL = '__SUPABASE_URL__';
export const SUPABASE_ANON_KEY = '__SUPABASE_ANON_KEY__';

// 左侧目录的几大块。key 对应 src/content/posts/ 下的子文件夹名，也是网址路径。
export const SECTIONS = {
	overview: { label: '概述', description: '关于这个网站、学习路线和常用资源。' },
	hardware: { label: '硬件', description: 'GPU、显存、算力、互联等硬件基础。' },
	compute: { label: '编程与计算架构', description: 'CUDA、算子实现、并行计算与编程模型。' },
	inference: { label: '推理系统', description: '推理优化、部署与推理框架。' },
} as const;

export type Section = keyof typeof SECTIONS;
export const SECTION_KEYS = Object.keys(SECTIONS) as Section[];
