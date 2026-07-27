// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import remarkCjkFriendly from 'remark-cjk-friendly';
import rehypeKatex from 'rehype-katex';
import sitemap from '@astrojs/sitemap';

// 注意：Astro 7 的默认 Markdown 处理器是 Sätteri（Rust 原生管线），它不运行
// remark / rehype 插件，且实测其 display math 存在缺陷（多行 $$ 会被当成
// plaintext 代码块）。因此这里显式切回 unified 管线以使用 remark-math +
// rehype-katex。详见 BUILD_PLAN.md §6。
export default defineConfig({
  site: 'https://winny1001.github.io',
  integrations: [sitemap()],
  markdown: {
    processor: unified({
      // remarkCjkFriendly：CommonMark 规定闭合的 ** 后面紧跟中文字符时不构成
      // 强调，于是「**注释：**字符串」会原样显示出星号。该插件实现 CommonMark
      // 下一版草案的 CJK 规则，让中文粗体/斜体正常工作。
      remarkPlugins: [remarkMath, remarkCjkFriendly],
      rehypePlugins: [rehypeKatex],
      // 关掉智能标点。技术文章里 os.system("/bin/sh")、'nctf{...}' 这类
      // 直引号如果被转成弯引号 “/bin/sh”，读者照抄就会出错。
      smartypants: false,
    }),
    syntaxHighlight: { type: 'shiki', excludeLangs: ['math'] },
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
      wrap: false,
    },
  },
});
