#!/usr/bin/env node
/**
 * 新建文章脚手架。
 *
 *   npm run new "OS实验之玩转linux内核" linux-kernel-lab
 *       -> src/content/posts/OS实验之玩转linux内核.md，front matter 里写 slug: linux-kernel-lab
 *          网址 /posts/linux-kernel-lab/
 *
 *   npm run new "Some English Title"
 *       -> src/content/posts/Some English Title.md，slug 自动由标题推出，不写 slug 字段
 *
 *   npm run new "标题" my-slug --lang en   -> 该文的英文译文（slug 与中文版相同）
 *
 * 设计：**文件名给你看，slug 给 URL 用**，两者独立。
 *   - 文件名随你取（中文也行），编辑器里一眼认得出是哪篇
 *   - front matter 的 slug 决定网址，保持短的英文，不会出现百分号编码
 *   - Typora 的图片目录按文件名生成（assets/<文件名>.assets/），与 URL 无关
 */
import { writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

/**
 * 已登记的分类。读 src/lib/categories.json——站点代码也读同一个文件，
 * 所以这里不会和实际站点脱节。分类是开放的，写新的也行，
 * 这个列表只是提示 + 决定分类页的显示顺序。
 */
const CATEGORIES = JSON.parse(
  await readFile(
    path.resolve(process.cwd(), 'src/lib/categories.json'),
    'utf8'
  )
);

const argv = process.argv.slice(2);
const langIdx = argv.indexOf('--lang');
const lang = langIdx >= 0 ? argv[langIdx + 1] : 'zh';
// 只有在 --lang 真的存在时才跳过它和它后面那个值。
// 写成 i !== langIdx + 1 会在 langIdx === -1 时变成 i !== 0，
// 把第一个位置参数（标题）误吃掉。
const skip = new Set(langIdx >= 0 ? [langIdx, langIdx + 1] : []);
const positional = argv.filter((a, i) => !skip.has(i) && !a.startsWith('--'));

const title = positional[0];
if (!title) {
  console.error('用法: npm run new "文章标题" [slug] [--lang en]');
  process.exit(1);
}

/** 由标题推 slug。只有纯 ASCII 标题才推得出来，中文标题必须手动给。 */
function toSlug(s) {
  return s
    .toLowerCase()
    .replace(/['"’”]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const explicitSlug = positional[1];

// 标题里只要有非 ASCII 字符，就必须显式给 slug，绝不猜。
// 否则「一篇没给 slug 的文章」这种标题会被剥成 "slug"——合法但毫无意义的网址。
if (!explicitSlug && /[^\x00-\x7F]/.test(title)) {
  console.error(
    `标题「${title}」含非 ASCII 字符，无法可靠地推出 slug。\n` +
      `请显式指定一个短英文作为网址：\n` +
      `  npm run new "${title}" your-slug`
  );
  process.exit(1);
}

const slug = explicitSlug || toSlug(title);
if (!slug) {
  console.error(
    `无法从「${title}」推出 slug。请手动指定：npm run new "${title}" your-slug`
  );
  process.exit(1);
}
if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.error(`slug 只能用小写字母、数字和连字符，收到：${slug}`);
  process.exit(1);
}

/**
 * 文件名去掉文件系统不允许的字符；空格换成连字符。
 * 空格不能留：Markdown 的 ![](path) 遇到空格就认为 URL 结束，
 * 图片语法会整段渲染成普通文字——文件在、路径对，就是不显示，
 * 属于最难查的那种静默失败。中文照常保留。
 */
const safeName = title
  .replace(/[/\\:*?"<>|]/g, '')
  .replace(/\s+/g, '-')
  .replace(/^[.\-]+|[.\-]+$/g, '')
  .trim();
if (!safeName) {
  console.error(`标题「${title}」去掉非法字符后为空，取个别的名字吧`);
  process.exit(1);
}

const POSTS = path.resolve(process.cwd(), 'src/content/posts');
const suffix = lang === 'zh' ? '' : `.${lang}`;
const target = path.join(POSTS, `${safeName}${suffix}.md`);

if (existsSync(target)) {
  console.error(`已存在，拒绝覆盖：${path.relative(process.cwd(), target)}`);
  process.exit(1);
}

// 用本地时区取日期，避免深夜写文章时 UTC 把日期算到前一天
const now = new Date();
const date = [
  now.getFullYear(),
  String(now.getMonth() + 1).padStart(2, '0'),
  String(now.getDate()).padStart(2, '0'),
].join('-');

// 文件名本身就能当 slug 时（纯 ASCII 且一致），就不写这一行，少一个字段
const needSlugField = safeName !== slug;
const lines = [
  '---',
  `title: ${title}`,
  `date: ${date}`,
  'description:',
  `category: ${CATEGORIES[0] ?? ''}`,
  'tags: []',
  ...(needSlugField ? [`slug: ${slug}`] : []),
  ...(lang === 'zh' ? [] : [`lang: ${lang}`]),
  'draft: true',
  '---',
  '',
  '',
];

await writeFile(target, lines.join('\n'), 'utf8');

const rel = path.relative(process.cwd(), target);
const assetsDir = `assets/${safeName}${suffix}.assets`;

console.log(`已创建 ${rel}`);
console.log('');
const urlBase = lang === 'zh' ? '/posts' : `/${lang}/posts`;
console.log(`  网址       ${urlBase}/${slug}/`);
if (needSlugField) {
  console.log(`             （由 front matter 的 slug 决定，与文件名无关）`);
}
console.log(
  `  category   已有：${CATEGORIES.join(' / ')}（也可以直接写新的，会自动多一个分类页）`
);
console.log('  draft      现在是 true，只在 npm run dev 下可见；发布前改成 false 或删掉这行');
console.log(`  图片       src/content/posts/${assetsDir}/`);
console.log(`             Typora 粘贴自动落这里，正文引用 ![说明](./${assetsDir}/图片名.png)`);
if (lang !== 'zh') {
  console.log('');
  console.log(`  提示       .${lang}.md 会被当成同 slug 那篇的译文：`);
  console.log('             列表里只出现中文那篇，两版在文章页互链。');
  console.log('             若想写一篇独立的英文文章（不是译文），');
  console.log('             去掉 --lang，改在 front matter 里写 lang: en');
}
