// 文档页两列示例的平衡（review.mjs 报出、balance-columns.mjs 照着改 docs.tsx 共用）：
// 两列各自的示例（id 与高度）→ 让两列最合适的一种挪法。每页在代码里写定左右列（apps/docs/src/site/Examples.tsx），
// 这里只挑改动小的挪法：一列末尾连着的几个整体挪到另一列末尾，或一列里任意一个挪到另一列末尾——
// 各列里示例的先后不变，本页目录的顺序不乱。
//
// 默认左列不短于右列（用户 2026-11-29）：空白宁可留在右下——右列更长时左下空一大块，读到左列末尾像页面断了。
// 右列比左列长就要挪；左列长一些可以，长出 COLUMN_SLACK 以上才算不齐。

/** 左列比右列长多少以内算齐（px，约一个小示例的高度） */
export const COLUMN_SLACK = 160;
/** 右列比左列长多少以内不管（px）：两列底边本来就差几个像素 */
export const RIGHT_SLACK = 24;

/** 一列的高度：示例的高度加上它们之间的间距 */
const heightOf = (items, gap) =>
  items.reduce((sum, item) => sum + item.height, 0) + gap * Math.max(0, items.length - 1);

/** 两列的“不好”程度：0 是合适；右列更长的罚得重（总比左列长的差） */
function badness(leftHeight, rightHeight) {
  const diff = leftHeight - rightHeight;
  // 右列长罚得重：右列长 170 与左列长 720 相比仍然不挑前者（BarChart 实际碰到）
  if (diff < -RIGHT_SLACK) return COLUMN_SLACK + 3 * -diff;
  return Math.max(0, diff - COLUMN_SLACK);
}

/**
 * 两列 → 最好的挪法；已经合适、或挪了也好不了时为 null。
 * 返回 { ids（要挪的示例，按原来的先后）, from（'left' | 'right'）, before, after（挪前、挪后左列减右列的底边差） }
 */
export function bestMove({ left, right, gap }) {
  const leftHeight = heightOf(left, gap);
  const rightHeight = heightOf(right, gap);
  const current = badness(leftHeight, rightHeight);
  if (current === 0) return null;
  // 左列第一个是整页的开头（基础用法），不挪
  const opener = left[0];
  let best = null;
  for (const [from, source, target] of [
    ['left', left, right],
    ['right', right, left],
  ]) {
    const candidates = [];
    // 末尾连着的 k 个整体挪过去（这一列至少留一个）
    for (let k = 1; k < source.length; k++) candidates.push(source.slice(-k));
    // 任意一个挪过去
    for (const item of source.slice(0, -1)) candidates.push([item]);
    for (const moved of candidates) {
      if (moved.includes(opener)) continue;
      const rest = source.filter((item) => !moved.includes(item));
      const [newLeft, newRight] =
        from === 'left' ? [rest, [...target, ...moved]] : [[...target, ...moved], rest];
      const after = badness(heightOf(newLeft, gap), heightOf(newRight, gap));
      if (!best || after < best.score)
        best = {
          ids: moved.map((item) => item.id),
          from,
          score: after,
          before: Math.round(leftHeight - rightHeight),
          after: Math.round(heightOf(newLeft, gap) - heightOf(newRight, gap)),
        };
    }
  }
  if (!best || best.score >= current) return null;
  const { score: _, ...move } = best;
  return move;
}
