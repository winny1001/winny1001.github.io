import { getCollection, type CollectionEntry } from 'astro:content';
import { DEFAULT_LANG, langFromId, slugFromId } from './slug';
import { CATEGORY_ORDER } from './site';

export type Post = CollectionEntry<'posts'>;

/** 生产构建排除草稿；开发时保留，便于预览 */
function visible(p: Post): boolean {
  return import.meta.env.DEV || !p.data.draft;
}

function byDateDesc(a: Post, b: Post): number {
  return b.data.date.getTime() - a.data.date.getTime();
}

/**
 * 文章正文的语言。优先取 front matter 的 lang，其次按文件名推断。
 *
 * 两者分工不同，不是重复：
 *   - 文件名的 .en 后缀决定 **URL 与配对**（index.en.md 是 index.md 的译文）
 *   - front matter 的 lang 声明 **正文是什么语言**，影响 <html lang>
 * 想用英文写一篇独立文章（不是译文），文件仍叫 foo.md，写 lang: en 即可。
 */
export function postLang(post: Post): string {
  return post.data.lang ?? langFromId(post.id);
}

/** 某个语言下的文章（给 /posts/ 和 /en/posts/ 两套路由生成页面用） */
export async function getPostsByRoute(
  lang: string = DEFAULT_LANG
): Promise<Post[]> {
  const all = await getCollection('posts');
  return all
    .filter((p) => langFromId(p.id) === lang)
    .filter(visible)
    .sort(byDateDesc);
}

/**
 * 列表用：中英文章混排，按日期倒序。
 *
 * 翻译对要去重——同一篇文章的中英两个版本共享 slug，若都列出来
 * 就是同一篇出现两次。保留默认语言那个，另一个版本从文章页互链进入。
 * 而独立的英文文章（没有同 slug 的中文版）会正常出现在列表里。
 */
export async function getAllPosts(): Promise<Post[]> {
  const all = (await getCollection('posts')).filter(visible);

  const defaultSlugs = new Set(
    all.filter((p) => langFromId(p.id) === DEFAULT_LANG).map((p) => slugFromId(p.id))
  );

  return all
    .filter(
      (p) =>
        langFromId(p.id) === DEFAULT_LANG || !defaultSlugs.has(slugFromId(p.id))
    )
    .sort(byDateDesc);
}

/** 找同一篇文章的其它语言版本（同 slug 即互为翻译） */
export async function getTranslations(post: Post): Promise<Post[]> {
  const all = await getCollection('posts');
  const slug = slugFromId(post.id);
  return all
    .filter((p) => p.id !== post.id && slugFromId(p.id) === slug)
    .filter(visible);
}

/**
 * 日期一律按 UTC 取字段。front matter 里写的是 YYYY-MM-DD，
 * 会被解析成 UTC 零点；若按本地时区格式化，东八区之外可能整体偏一天。
 */
export function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function yearOf(d: Date): number {
  return d.getUTCFullYear();
}

/** 按年份分组，年份倒序 */
export function groupByYear(posts: Post[]): [number, Post[]][] {
  const map = new Map<number, Post[]>();
  for (const p of posts) {
    const y = yearOf(p.data.date);
    if (!map.has(y)) map.set(y, []);
    map.get(y)!.push(p);
  }
  return [...map.entries()].sort((a, b) => b[0] - a[0]);
}

/** 列表里的前后篇。posts 已按日期倒序，所以「上一篇」是更早的那篇 */
export function getAdjacent(posts: Post[], post: Post) {
  const i = posts.findIndex((p) => p.id === post.id);
  return {
    older: i >= 0 && i < posts.length - 1 ? posts[i + 1] : undefined,
    newer: i > 0 ? posts[i - 1] : undefined,
  };
}

/** 标签 -> 篇数，按篇数倒序、同数按名称 */
export function tagCounts(posts: Post[]): [string, number][] {
  const map = new Map<string, number>();
  for (const p of posts) {
    for (const t of p.data.tags) map.set(t, (map.get(t) ?? 0) + 1);
  }
  return [...map.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
  );
}

/**
 * 站点实际用到的分类，按 CATEGORY_ORDER 的偏好排序，
 * 没登记过的排在后面（按字母序），保证新分类立刻可见。
 */
export function getCategories(posts: Post[]): string[] {
  const used = [...new Set(posts.map((p) => p.data.category))];
  const rank = (c: string) => {
    const i = (CATEGORY_ORDER as readonly string[]).indexOf(c);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  return used.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

/** 某一级分类下的文章数 */
export function categoryCounts(posts: Post[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const p of posts) {
    map.set(p.data.category, (map.get(p.data.category) ?? 0) + 1);
  }
  return map;
}

/** 文章的规范链接 */
export function postHref(post: Post): string {
  const lang = langFromId(post.id);
  const slug = slugFromId(post.id);
  return lang === DEFAULT_LANG ? `/posts/${slug}/` : `/${lang}/posts/${slug}/`;
}
