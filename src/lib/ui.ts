/**
 * 界面文案。凡是站点自己的按钮、标签、提示都从这里取，不写死在组件里。
 *
 * 语言由 SITE.uiLang 统一决定，**与文章本身的语言无关**：
 * 站名、tagline、导航本来就是英文，外壳保持一套语言；
 * 文章则各自是什么语言就显示什么语言，列表里中英混排。
 */
/**
 * 语言的「自称」：切换链接一律用目标语言自己的名字，
 * 而不是当前界面语言的译名——中文读者看到「English」比看到「英文版」
 * 更快判断点进去是什么，反之亦然。维基百科的语言列表就是这个惯例。
 */
const ENDONYM: Record<string, string> = {
  zh: '中文',
  en: 'English',
  ja: '日本語',
};

export const STRINGS = {
  en: {
    toc: 'Contents',
    backToTop: 'Back to top',
    search: 'Search',
    searchTitle: 'Search (press /)',
    searchDialogLabel: 'Search this site',
    searchHint: 'Press Esc to close',
    themeToggle: 'Toggle color scheme',
    recent: 'Recent',
    tags: 'Tags',
    allPosts: 'All posts',
    viewAll: (n: number) => `View all ${n} posts →`,
    count: (n: number) => `${n} ${n === 1 ? 'post' : 'posts'}`,
    categories: 'Categories',
    categoriesIntro:
      'Each post belongs to one category; finer topics are handled by tags.',
    allCategories: '← All categories',
    allCategoriesAndTags: '← All categories and tags',
    notFoundTitle: 'Page not found',
    notFoundBody: 'There is no page at this address.',
    goHome: 'Home',
    goAllPosts: 'All posts',
    otherLanguage: (lang: string) => `${ENDONYM[lang] ?? lang.toUpperCase()} →`,
    searchUnavailable: (why: string) =>
      `Search unavailable: ${why}<br>The index is built by <code>npm run build</code>; it does not exist under <code>npm run dev</code>.`,
    pagefind: {
      placeholder: 'Search posts…',
      clear_search: 'Clear',
      load_more: 'Load more',
      search_label: 'Search this site',
      zero_results: 'No results for “[SEARCH_TERM]”',
      many_results: '[COUNT] results for “[SEARCH_TERM]”',
      one_result: '1 result for “[SEARCH_TERM]”',
      searching: 'Searching…',
    },
  },
  zh: {
    toc: '目录',
    backToTop: '回到顶部',
    search: '搜索',
    searchTitle: '搜索（按 / 唤起）',
    searchDialogLabel: '站内搜索',
    searchHint: '按 Esc 关闭',
    themeToggle: '切换配色',
    recent: '最近',
    tags: '标签',
    allPosts: '全部文章',
    viewAll: (n: number) => `查看全部 ${n} 篇 →`,
    count: (n: number) => `${n} 篇`,
    categories: '分类',
    categoriesIntro: '每篇文章属于一个大类；更细的主题用标签。',
    allCategories: '← 全部分类',
    allCategoriesAndTags: '← 全部分类与标签',
    notFoundTitle: '页面不存在',
    notFoundBody: '这个地址没有对应的页面。',
    goHome: '回首页',
    goAllPosts: '看全部文章',
    otherLanguage: (lang: string) => `${ENDONYM[lang] ?? lang.toUpperCase()} →`,
    searchUnavailable: (why: string) =>
      `搜索暂不可用：${why}<br>索引在 <code>npm run build</code> 时生成，<code>npm run dev</code> 下没有索引。`,
    pagefind: {
      placeholder: '搜索文章…',
      clear_search: '清除',
      load_more: '加载更多',
      search_label: '搜索本站',
      zero_results: '没有找到「[SEARCH_TERM]」',
      many_results: '找到 [COUNT] 条「[SEARCH_TERM]」',
      one_result: '找到 1 条「[SEARCH_TERM]」',
      searching: '搜索中…',
    },
  },
} as const;

export type UIStrings = (typeof STRINGS)['en'];

export function ui(lang: string): UIStrings {
  return (STRINGS as Record<string, UIStrings>)[lang] ?? STRINGS.en;
}
