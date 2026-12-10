// 全站配置：改这里就能改网站名称、作者和左侧目录结构。

export const SITE_TITLE = '徐瞳的AI学习笔记';
export const SITE_DESCRIPTION = '记录我学习人工智能的过程。';
export const AUTHOR = '你的名字';
export const GITHUB_URL = 'https://github.com/';

// 划词留言功能用的 Supabase 配置（anon key 是公开的，RLS 会保护数据）。
export const SUPABASE_URL = 'https://jglxqujqwgljjhxvmkwu.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_wEznHnEHKHTBjbhIpsBVag_7cPOAzIN';

// 左侧目录结构：
// - 顶层是「板块」(section)，key 对应 src/content/posts/ 下的文件夹名。
// - 每个板块里可以有「子目录」(subsections)：key 是子文件夹名，值是显示的中文名。
// - 文章两种放法：
//     1) 直接放在板块下：src/content/posts/hardware/gpu.md
//     2) 放在子目录下：src/content/posts/hardware/gpu/basics.md
//   想加子目录，就在某个板块的 subsections 里加一行 "文件夹名: '显示名'"。
export const SECTIONS = {
	overview: {
		label: '概述',
		description: '关于这个网站、学习路线和常用资源。',
		subsections: {},
	},
	'ai-algorithms': {
		label: 'AI算法与模型训练',
		description: '机器学习、深度学习算法，以及模型训练与调优。',
		subsections: {},
	},
	hardware: {
		label: '硬件',
		description: 'GPU、显存、算力、互联等硬件基础。',
		subsections: {
			gpu: 'GPU',
		},
	},
	compute: {
		label: '编程与计算架构',
		description: 'CUDA、算子实现、并行计算与编程模型。',
		subsections: {},
	},
	inference: {
		label: '推理系统',
		description: '推理优化、部署与推理框架。',
		subsections: {},
	},
	ontology: {
		label: '本体论',
		description: '概念建模、知识表示与知识图谱中的本体。',
		subsections: {},
	},
} as const;

export type Section = keyof typeof SECTIONS;
export const SECTION_KEYS = Object.keys(SECTIONS) as Section[];
