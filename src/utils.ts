import { type CollectionEntry, getCollection } from 'astro:content';
import { type Category, CATEGORY_KEYS } from './consts';

export type Post = CollectionEntry<'posts'>;

/** 给站内路径加上 base 前缀，部署到 https://用户名.github.io/仓库名/ 时也能正常跳转。 */
export function url(path = '/'): string {
	const base = import.meta.env.BASE_URL.replace(/\/$/, '');
	const clean = path.startsWith('/') ? path : `/${path}`;
	return `${base}${clean}`;
}

/** 文章 id 形如 "logs/2026-12-08-start"，第一段就是栏目。 */
export function categoryOf(post: Post): Category {
	const key = post.id.split('/')[0];
	if (!CATEGORY_KEYS.includes(key as Category)) {
		throw new Error(
			`文章 "${post.id}" 不在任何栏目文件夹里。请放到 src/content/posts/ 下的 ${CATEGORY_KEYS.join(' / ')} 之一。`,
		);
	}
	return key as Category;
}

export function postUrl(post: Post): string {
	return url(`/${post.id}/`);
}

/** 获取已发布文章（排除 draft），按日期从新到旧排序；可按栏目过滤。 */
export async function getPosts(category?: Category): Promise<Post[]> {
	const all = await getCollection('posts', (p) => !p.data.draft);
	return all
		.filter((p) => !category || categoryOf(p) === category)
		.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}
