import { type CollectionEntry, getCollection } from 'astro:content';
import { type Section, SECTION_KEYS } from './consts';

export type Post = CollectionEntry<'posts'>;

/** 给站内路径加上 base 前缀，部署到 https://用户名.github.io/仓库名/ 时也能正常跳转。 */
export function url(path = '/'): string {
	const base = import.meta.env.BASE_URL.replace(/\/$/, '');
	const clean = path.startsWith('/') ? path : `/${path}`;
	return `${base}${clean}`;
}

/** 文章 id 形如 "overview/start"，第一段就是所属板块。 */
export function sectionOf(post: Post): Section {
	const key = post.id.split('/')[0];
	if (!SECTION_KEYS.includes(key as Section)) {
		throw new Error(
			`文章 "${post.id}" 不在任何板块文件夹里。请放到 src/content/posts/ 下的 ${SECTION_KEYS.join(' / ')} 之一。`,
		);
	}
	return key as Section;
}

export function postUrl(post: Post): string {
	return url(`/${post.id}/`);
}

/** 获取已发布文章（排除 draft），按日期从新到旧排序；可按板块过滤。 */
export async function getPosts(section?: Section): Promise<Post[]> {
	const all = await getCollection('posts', (p) => !p.data.draft);
	return all
		.filter((p) => !section || sectionOf(p) === section)
		.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}
