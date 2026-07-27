export const DEFAULT_LANG = 'zh';

/**
 * 由文件路径解析出 { lang, slug }，规则钉死如下（不依赖 Astro 的隐式默认行为）：
 *
 *   hexo-tinkering.md              -> { lang: 'zh', slug: 'hexo-tinkering' }
 *   linux-kernel-lab/index.md      -> { lang: 'zh', slug: 'linux-kernel-lab' }
 *   linux-kernel-lab/index.en.md   -> { lang: 'en', slug: 'linux-kernel-lab' }
 *   hexo-tinkering.en.md           -> { lang: 'en', slug: 'hexo-tinkering' }
 *
 * 即：文件夹名（或文件名）就是 slug；文件名尾部的两字母语言后缀决定语言。
 * 同一篇文章的中英版本共享同一个 slug，因此天然互为翻译，无需额外字段关联。
 */
export function parseEntryPath(entry: string): { lang: string; slug: string } {
  let p = entry.replace(/\.md$/, '');

  let lang = DEFAULT_LANG;
  const langMatch = p.match(/\.([a-z]{2})$/);
  if (langMatch) {
    lang = langMatch[1];
    p = p.slice(0, -3);
  }

  // 文件夹式文章：目录名即 slug
  p = p.replace(/(^|\/)index$/, '');

  return { lang, slug: p };
}

/** entry id 的构成：中文版就是 slug，其它语言加语言前缀，保证 id 全局唯一 */
export function buildId(lang: string, slug: string): string {
  return lang === DEFAULT_LANG ? slug : `${lang}/${slug}`;
}

/** 从 entry id 反推语言 */
export function langFromId(id: string): string {
  const m = id.match(/^([a-z]{2})\//);
  return m ? m[1] : DEFAULT_LANG;
}

/** 从 entry id 反推 URL slug（去掉语言前缀） */
export function slugFromId(id: string): string {
  return id.replace(/^[a-z]{2}\//, '');
}

/** 某语言下文章的 URL 前缀 */
export function postsBase(lang: string): string {
  return lang === DEFAULT_LANG ? '/posts' : `/${lang}/posts`;
}
