#!/usr/bin/env node
/**
 * 全站链接与资源检查（直接在 dist/ 上做静态解析，不依赖起服务）。
 *
 * 检查四类：
 *   1. 站内页面链接   /posts/foo/  ->  dist/posts/foo/index.html 是否存在
 *   2. 资源引用       img / link / script 的 src、href
 *   3. 页内锚点       #标题id 是否真的存在于目标页面（TOC 链接靠这个验证）
 *   4. 外链           只统计不请求
 */
import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const DIST = path.resolve(process.cwd(), 'dist');

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

/** 把站内 URL 解析成 dist 里的实际文件路径 */
function resolveToFile(url) {
  const clean = decodeURIComponent(url.split('#')[0].split('?')[0]);
  const p = path.join(DIST, clean);
  if (existsSync(p) && !clean.endsWith('/')) return p;
  const asIndex = path.join(p, 'index.html');
  if (existsSync(asIndex)) return asIndex;
  if (existsSync(p)) return p;
  return null;
}

const all = await walk(DIST);
const htmls = all.filter((f) => f.endsWith('.html'));

/** 每个页面里出现过的 id，用来验证锚点 */
const idsByFile = new Map();
for (const f of htmls) {
  const h = await readFile(f, 'utf8');
  idsByFile.set(f, new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
}

const broken = { page: [], asset: [], anchor: [] };
let counts = { page: 0, asset: 0, anchor: 0, external: 0 };

/**
 * 目录公式渲染的哨兵。
 *
 * 正文标题里渲染了 KaTeX 的，目录里对应那条链接也必须渲染了 KaTeX。
 * 这条断言防的是一种静默回退：rehypeHeadingIds 依赖「unified 按函数引用去重」
 * 才能抢在 rehypeKatex 之前跑，一旦 @astrojs/markdown-remark 装出第二份副本，
 * 引用不再相同，去重失效，Astro 末尾那次会真的再跑一遍并整体重赋
 * file.data.astro.headings，parts 全丢。届时构建成功、锚点不断、check 全绿，
 * 只有目录文字悄悄变回「构造 s1s_1s1」——没有这条断言就没人会发现。
 */
const tocMathBroken = [];
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

for (const f of htmls) {
  const rel = path.relative(DIST, f);
  const h = await readFile(f, 'utf8');

  const nav = h.match(/<nav class="toc"[\s\S]*?<\/nav>/)?.[0];
  if (nav) {
    for (const m of h.matchAll(/<h[1-6] id="([^"]+)"[^>]*>([\s\S]*?)<\/h[1-6]>/g)) {
      if (!m[2].includes('class="katex"')) continue;
      const link = nav.match(
        new RegExp(`<a href="#${escapeRe(m[1])}">[\\s\\S]*?</a>`)
      );
      if (link && !link[0].includes('class="katex"')) {
        tocMathBroken.push(`${rel} #${m[1]}`);
      }
    }
  }

  const refs = [
    ...[...h.matchAll(/<a\s[^>]*href="([^"]+)"/g)].map((m) => ['link', m[1]]),
    ...[...h.matchAll(/<img\s[^>]*src="([^"]+)"/g)].map((m) => ['asset', m[1]]),
    ...[...h.matchAll(/<link\s[^>]*href="([^"]+)"/g)].map((m) => ['asset', m[1]]),
    ...[...h.matchAll(/<script\s[^>]*src="([^"]+)"/g)].map((m) => ['asset', m[1]]),
  ];

  for (const [kind, raw] of refs) {
    if (/^(https?:|mailto:|data:|javascript:)/.test(raw)) {
      counts.external++;
      continue;
    }

    // 纯页内锚点
    if (raw.startsWith('#')) {
      counts.anchor++;
      const id = decodeURIComponent(raw.slice(1));
      if (id && !idsByFile.get(f)?.has(id)) {
        broken.anchor.push(`${rel} -> ${raw}`);
      }
      continue;
    }

    if (!raw.startsWith('/')) continue; // 相对路径在构建后已被重写，理论上不该出现

    const target = resolveToFile(raw);
    if (!target) {
      broken[kind === 'link' ? 'page' : 'asset'].push(`${rel} -> ${raw}`);
      continue;
    }
    counts[kind === 'link' ? 'page' : 'asset']++;

    // 带锚点的站内链接，验证目标页面里有这个 id
    if (raw.includes('#') && target.endsWith('.html')) {
      const id = decodeURIComponent(raw.split('#')[1]);
      counts.anchor++;
      if (id && !idsByFile.get(target)?.has(id)) {
        broken.anchor.push(`${rel} -> ${raw}`);
      }
    }
  }
}

const show = (label, arr) => {
  console.log(`${label}: ${arr.length}`);
  arr.slice(0, 10).forEach((x) => console.log(`    ${x}`));
  if (arr.length > 10) console.log(`    …还有 ${arr.length - 10} 条`);
};

console.log(`页面总数:        ${htmls.length}`);
console.log(`站内页面链接:    ${counts.page} 条`);
console.log(`资源引用:        ${counts.asset} 条`);
console.log(`锚点:            ${counts.anchor} 条`);
console.log(`外链（不请求）:  ${counts.external} 条`);
console.log('');
show('断掉的页面链接', broken.page);
show('缺失的资源', broken.asset);
show('指向不存在 id 的锚点', broken.anchor);
show('标题渲染了公式但目录没渲染', tocMathBroken);

const bad =
  broken.page.length +
  broken.asset.length +
  broken.anchor.length +
  tocMathBroken.length;
console.log('');
console.log(bad === 0 ? '✅ 全站无断链' : `❌ ${bad} 处问题`);
process.exit(bad === 0 ? 0 : 1);
