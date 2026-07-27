import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { parseEntryPath, buildId } from './lib/slug';

const posts = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/posts',
    generateId: ({ entry, data }) => {
      const { lang, slug } = parseEntryPath(entry);
      // front matter 的 slug 只覆盖 slug 部分，语言仍由文件名决定，
      // 避免中英版本都写了 slug 时 id 撞车
      const finalSlug = typeof data?.slug === 'string' && data.slug ? data.slug : slug;
      return buildId(lang, finalSlug);
    },
  }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    description: z.string().optional(),
    /**
     * 一级分类。开放字符串，不是固定枚举——写一个新的就自动多一个分类，
     * 不用改代码。代价是打错字会静默多出一个分类，所以 `npm run check`
     * 会把没在 site.ts 的 CATEGORY_ORDER 里登记过的分类列出来提醒你。
     */
    category: z.string().min(1),
    tags: z.array(z.string()).default([]),
    slug: z.string().optional(),
    draft: z.boolean().default(false),
    /**
     * 文章正文的语言，影响 <html lang>（屏幕阅读器与断词都依赖它）。
     * 不写就按文件名推断：index.en.md 是 en，其余是 zh。
     * 想用英文写一篇独立文章（不是某篇中文的译文）时，
     * 文件仍叫 foo.md，在这里写 lang: en 即可。
     */
    lang: z.string().optional(),
  }),
});

export const collections = { posts };
