#!/usr/bin/env node
/**
 * 内容完整性校验：遍历所有文章的图片引用，逐个确认目标文件真实存在。
 * 同时统计残留的旧写法（原始 <img> 标签、旧的 "文件夹/图片" 路径）。
 */
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { load as yamlLoad } from 'js-yaml';

const POSTS = path.resolve(process.cwd(), 'src/content/posts');

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const all = await walk(POSTS);
const mds = all.filter((f) => f.endsWith('.md'));
const imgFiles = all.filter((f) => /\.(png|jpe?g|gif|webp|svg)$/i.test(f));

let refs = 0;
const missing = [];
const badSlugs = [];
const seenCategories = new Map();
const spacedPaths = [];
const legacyImgTags = [];
const legacyPaths = [];
const orphans = new Set(imgFiles);

for (const md of mds) {
  const raw = await readFile(md, 'utf8');
  const dir = path.dirname(md);

  // 生效的 slug 必须是 URL 安全的。文件名可以随便取（中文也行），
  // 但那样就必须在 front matter 里写 slug，否则网址会变成一长串
  // 百分号编码。这个错在构建时不会报，只会静默产出难看的 URL，
  // 所以在这里拦住。
  const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const data = fm ? yamlLoad(fm[1]) ?? {} : {};
  const nameSlug = path
    .basename(md, '.md')
    .replace(/\.[a-z]{2}$/, '');
  const effective = typeof data.slug === 'string' && data.slug ? data.slug : nameSlug;
  if (!/^[a-z0-9][a-z0-9-]*$/.test(effective)) {
    badSlugs.push(
      `${path.relative(POSTS, md)} -> 生效 slug 是 ${JSON.stringify(effective)}` +
        (data.slug ? '' : '（未写 slug 字段，取的是文件名）')
    );
  }

  if (typeof data.category === 'string' && data.category) {
    const list = seenCategories.get(data.category) ?? [];
    list.push(path.relative(POSTS, md));
    seenCategories.set(data.category, list);
  }

  for (const m of raw.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) {
    const src = m[1].trim();
    if (/^https?:\/\//.test(src)) continue;
    refs++;
    if (!src.startsWith('./')) legacyPaths.push(`${path.relative(POSTS, md)} -> ${src}`);
    // 路径里有空格且没用 <> 包裹：Markdown 会在空格处截断 URL，
    // 整段图片语法渲染成普通文字。文件存在，所以下面的存在性检查抓不到它。
    if (/\s/.test(src) && !src.startsWith('<')) {
      spacedPaths.push(`${path.relative(POSTS, md)} -> ${src}`);
    }
    const abs = path.resolve(dir, src);
    if (!existsSync(abs)) missing.push(`${path.relative(POSTS, md)} -> ${src}`);
    else orphans.delete(abs);
  }

  for (const m of raw.matchAll(/<img\s[^>]*>/g)) {
    legacyImgTags.push(`${path.relative(POSTS, md)}: ${m[0].slice(0, 60)}`);
  }
}

const fmt = (label, arr, limit = 8) => {
  console.log(`${label}: ${arr.length}`);
  arr.slice(0, limit).forEach((x) => console.log(`    ${x}`));
  if (arr.length > limit) console.log(`    …还有 ${arr.length - limit} 条`);
};

// 分类是开放字符串，写错一个字母会静默多出一个分类。
// 这里把没登记过的列出来——不算错误，只是让新分类和拼写错误
// 都无法悄悄溜过去。
// 登记表读 src/lib/categories.json（站点代码读的是同一个文件），
// 而不是去正则解析 site.ts 的源码——那种解析法改个写法就会静默失效。
const known = new Set(
  JSON.parse(
    await readFile(path.resolve(process.cwd(), 'src/lib/categories.json'), 'utf8')
  )
);
const unregistered = [...seenCategories.entries()]
  .filter(([c]) => !known.has(c))
  .map(([c, files]) => `${c}（${files.length} 篇：${files.slice(0, 3).join(', ')}）`);

console.log(`文章数:        ${mds.length}`);
console.log(`分类:          ${[...seenCategories.keys()].join(', ')}`);
console.log(`图片文件数:    ${imgFiles.length}`);
console.log(`图片引用数:    ${refs}`);
if (unregistered.length) {
  console.log('');
  console.log('ℹ️  未登记的分类（新分类请加进 site.ts 的 CATEGORY_ORDER 以固定顺序；');
  console.log('    若是打错字，改回来即可。不影响构建）：');
  unregistered.forEach((x) => console.log(`    ${x}`));
  console.log('');
}
fmt('slug 不是 URL 安全的（会产生百分号编码网址）', badSlugs);
fmt('路径含空格且未用 <> 包裹（Markdown 不会渲染成图片）', spacedPaths);
fmt('引用了但文件不存在', missing);
fmt('残留 <img> 标签', legacyImgTags);
fmt('非 ./ 开头的本地路径', legacyPaths);
fmt('存在但没被任何文章引用（孤儿图）', [...orphans].map((f) => path.relative(POSTS, f)));

const ok =
  missing.length === 0 &&
  legacyImgTags.length === 0 &&
  legacyPaths.length === 0 &&
  badSlugs.length === 0 &&
  spacedPaths.length === 0;
console.log(ok ? '\n✅ 全部通过' : '\n❌ 存在问题');
process.exit(ok ? 0 : 1);
