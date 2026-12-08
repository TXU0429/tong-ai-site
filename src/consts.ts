// 全站配置：改这里就能改网站名称、作者和栏目。

export const SITE_TITLE = '我的 AI 学习笔记';
export const SITE_DESCRIPTION = '记录我学习人工智能的过程：日志、笔记、项目和资源。';
export const AUTHOR = '你的名字';
export const GITHUB_URL = 'https://github.com/';

// 四个栏目。key 对应 src/content/posts/ 下的子文件夹名，也是网址路径。
export const CATEGORIES = {
	logs: { label: '学习日志', description: '按日期记录每天学了什么、卡在哪里、怎么解决的。' },
	notes: { label: '知识笔记', description: '按主题整理的知识点：机器学习、深度学习、大模型等。' },
	projects: { label: '项目实践', description: '动手做的小项目，附代码和复盘。' },
	resources: { label: '资源清单', description: '看过的课程、书、论文和文章，附简评。' },
} as const;

export type Category = keyof typeof CATEGORIES;
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];
