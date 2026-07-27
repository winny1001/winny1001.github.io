/** 首页自我介绍。一个数组元素是一段，以后想多写几段直接往下加。 */
const intro = ['A noob researcher in cybersecurity. I tinker, and I write it down.'];

/** 站点级文案与配置，改这里即可，不必翻组件 */
export const SITE = {
  /** 站名：浏览器标题、首屏大标题、RSS 都用它 */
  title: "Winny's Patch",
  /** 左上角的标识，刻意比站名短 */
  brand: 'Winny',
  /** 座右铭，跟在首屏站名下面 */
  tagline: 'just do it!',
  intro,
  /** <meta name="description"> 与各页的默认描述 */
  description: intro.join(' '),
  url: 'https://winny1001.github.io',
  author: 'Winny',
  github: 'https://github.com/winny1001',
  /** 首页「最近文章」显示几篇 */
  homePostCount: 5,
  /**
   * 界面文案的语言（导航、按钮、页头这些站点自己的字）。
   * 与文章语言无关——文章是什么语言就显示什么语言，列表里中英混排。
   * 之所以用英文：站名、tagline、自我介绍、导航本来就是英文，
   * 外壳统一成一套语言才自洽。改成 'zh' 即可整站换回中文界面。
   */
  uiLang: 'en',
} as const;

export const NAV = [
  { href: '/posts/', label: 'Posts' },
  { href: '/categories/', label: 'Categories' },
  { href: '/about/', label: 'About' },
] as const;

import categories from './categories.json';

/**
 * 分类的展示顺序偏好。**这不是白名单** —— 文章里写任何分类都能用，
 * 新分类会自动出现在分类页上。这个数组只决定「先显示谁」：
 * 列在这里的按此顺序排在前面，没列的按字母序排在后面。
 *
 * 真身在 src/lib/categories.json —— 站点代码和 scripts/ 下的工具都读它，
 * 这样只有一处需要维护。改分类顺序、加新分类，只改那个 JSON。
 */
export const CATEGORY_ORDER: readonly string[] = categories;
