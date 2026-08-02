import katex from 'katex';
import { visit } from 'unist-util-visit';

export type TocPart =
  | { type: 'text'; value: string }
  | { type: 'math'; value: string; html: string | null };

/**
 * 让目录里的行内公式真正渲染出来。
 *
 * 必须**紧夹**在 rehypeHeadingIds 和 rehypeKatex 中间，中间不许插任何插件：
 * 下面靠自增计数 i 把「第 i 个标题元素」对应到 headings[i]，一旦有插件在两者
 * 之间增删了 h 元素，对应关系就整体错位——A 标题的公式会挂到 B 标题上，而且
 * 不报错、不断链、check 全绿，只是目录内容张冠李戴。
 *   - rehypeHeadingIds 先跑，才有 file.data.astro.headings 可改写；
 *   - rehypeKatex 后跑，此时公式还是 <code class="language-math math-inline">，
 *     LaTeX 源码原样躺在里面。等 KaTeX 跑完，同一个公式会被展开成三份平行
 *     表示（MathML、<annotation> 里的 LaTeX、aria-hidden 的视觉排版），
 *     而 rehypeHeadingIds 抽标题文本时不加区分地把子树里所有文本节点拼起来，
 *     「### 构造 $s_1$」就成了「构造 s1s_1s1」——目录和 <h3 id> 一起中招。
 */
export function rehypeTocMath() {
  return function (tree: any, file: any) {
    const headings = file.data?.astro?.headings;
    // 拿不到就什么都不做。这说明 rehypeHeadingIds 没排在前面，Astro 会在
    // 管线末尾补跑一次，行为退回改动前的样子，不会把构建搞崩。
    if (!Array.isArray(headings) || headings.length === 0) return;

    let i = 0;
    visit(tree, (node: any) => {
      // 这三行判定是从 @astrojs/markdown-remark 的 rehype-collect-headings.js
      // 逐字抄来的。不要「顺手」改成 /^h[1-6]$/：只有两边选中的元素集合完全
      // 一致，下面按序号对齐 headings[i] 才成立。
      if (node.type !== 'element') return;
      const { tagName } = node;
      if (tagName[0] !== 'h') return;
      if (!/h([0-6])/.exec(tagName)) return;

      const heading = headings[i++];
      if (!heading) return;

      const parts: TocPart[] = [];
      const pushText = (v: string) => {
        if (!v) return;
        const last = parts[parts.length - 1];
        if (last && last.type === 'text') last.value += v;
        else parts.push({ type: 'text', value: v });
      };

      let sawMath = false;
      const walk = (n: any) => {
        for (const child of n.children ?? []) {
          if (isMath(child)) {
            sawMath = true;
            const latex = rawText(child).trim();
            let html: string | null;
            try {
              html = katex.renderToString(latex, {
                // 目录是窄栏，块级公式的 display:block + margin 会把目录项撕开，
                // 一律按行内渲染。这里恒为 false，所以目录里永远产不出
                // .katex-display——哪天改成按 math-display 条件传值，记得同时
                // 给 .toc .katex-display 补一条 display:inline 的兜底样式。
                displayMode: false,
                // 一个笔误不该让整站构建挂掉，KaTeX 会渲染成红色错误标记。
                throwOnError: false,
                // 必须保留 MathML：katex-html 那半边是 aria-hidden 的，
                // 只留它会让目录链接的可访问名退化成只剩前半句中文。
                output: 'htmlAndMathml',
                // 默认即 false，写出来是为了明示：\href、\url、\htmlStyle
                // 这类能注入属性的命令一律拒绝。
                trust: false,
              });
            } catch {
              html = null; // 兜底：目录退回显示 LaTeX 源码
            }
            parts.push({ type: 'math', value: latex, html });
            continue;
          }
          if (child.type === 'element') {
            walk(child); // 公式可能嵌在 <strong> / <em> 里
            continue;
          }
          if (child.type === 'text') {
            pushText(child.value);
            continue;
          }
          if (child.type === 'raw') {
            // 与 rehypeHeadingIds 保持一致：形如 <br/> 的裸标签不计入文本
            if (/^\n?<.*>\n?$/.test(child.value)) continue;
            pushText(child.value);
          }
        }
      };
      walk(node);

      if (!sawMath) return; // 纯文本标题保持原样，把改动面压到最小

      heading.parts = parts;
      // 降级值：万一 Toc 不认识 parts，至少显示「构造 $s_1$」而不是
      // 「构造 s1s_1s1」。这里不会影响 slug——slug 在 rehypeHeadingIds
      // 里已经定好了。
      heading.text = parts
        .map((p) => (p.type === 'math' ? `$${p.value}$` : p.value))
        .join('');
    });
  };
}

function classList(node: any): string[] {
  const c = node.properties?.className;
  if (Array.isArray(c)) return c;
  if (typeof c === 'string') return c.split(/\s+/);
  return [];
}

/** remark-math 产出的公式节点：<code class="language-math math-inline"> */
function isMath(node: any): boolean {
  if (node?.type !== 'element' || node.tagName !== 'code') return false;
  const cls = classList(node);
  return cls.includes('math-inline') || cls.includes('math-display');
}

function rawText(node: any): string {
  let out = '';
  visit(node, (child: any) => {
    if (child.type === 'text' || child.type === 'raw') out += child.value;
  });
  return out;
}
