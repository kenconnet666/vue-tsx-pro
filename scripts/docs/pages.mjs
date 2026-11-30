/**
 * 组件文档页的结构（apps/docs/src/components/<分类>/<组件>/docs.tsx）：每一页照同一个模板写，
 *   - meta.title 是“组件名 中文名”，组件名与目录名一致；meta.description 是一句话、句号结尾
 *   - 用 DocPage，写了 meta 与 imports（页头的导入语句）
 *   - 至少一个 Example；有 API 表（ApiReference）。示例一般放进两列的 Examples，要整行宽度的（弹出层、整页、
 *     画布）直接上下排——哪种排法好看由巡检（两列的高度平衡）判断，这里不查
 *   - 组合展示页（SHOWCASES：用好几个组件拼出整页，没有自己的组件）不要 imports 与 API 表
 *   - demo 目录里的示例都被页面用到（没有孤立的示例文件），页面导入的示例都存在
 * 还要人看的（两列平衡、示例好不好看）由 pnpm -C apps/docs review 巡检。
 *
 * 用法：node scripts/docs/pages.mjs（pnpm -C apps/docs check:pages），有不合的以非零退出
 */
import { existsSync, globSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { root } from '../lib/repo.mjs';

const pages = globSync('apps/docs/src/components/*/*/docs.tsx', { cwd: root }).map((path) =>
  path.split('\\').join('/'),
);
const problems = [];
/** 组合展示页：讲的是怎样用好几个组件拼出整页，没有一个对应的组件 */
const SHOWCASES = new Set(['Dashboard', 'PageTemplates', 'Workflow']);

for (const page of pages) {
  const dir = dirname(page);
  const name = basename(dir);
  const text = readFileSync(join(root, page), 'utf8');
  const report = (message) => problems.push(`${page}：${message}`);

  const title = text.match(/\btitle:\s*'([^']*)'/)?.[1];
  if (!title) report('meta 里没有 title');
  else if (!title.startsWith(`${name} `) || title.length <= name.length + 1)
    report(`title 应是“${name} 中文名”，现在是“${title}”`);
  const description = text
    .match(/\bdescription:\s*(?:'([^']*)'|`([^`]*)`)/)
    ?.slice(1)
    .find(Boolean);
  if (!description) report('meta 里没有 description');
  else if (!/[。！]$/.test(description.trim())) report('description 应是一句话、句号结尾');

  if (!/<DocPage\b[^>]*\bmeta=\{meta\}/s.test(text)) report('没有用 <DocPage meta={meta}>');
  if (!/<Example\b/.test(text)) report('没有示例（<Example>）');
  if (!SHOWCASES.has(name)) {
    if (!/<DocPage\b[^>]*\bimports=/s.test(text)) report('DocPage 没写 imports（页头的导入语句）');
    if (!/<ApiReference\b/.test(text)) report('没有 API 表（<ApiReference>）');
  }

  // 示例文件：导入的都在，demo 目录里的都被导入
  const imported = new Set(
    [...text.matchAll(/from '\.\/demo\/([\w-]+)\.tsx\?demo'/g)].map((match) => match[1]),
  );
  for (const demo of imported)
    if (!existsSync(join(root, dir, 'demo', `${demo}.tsx`)))
      report(`导入的示例 demo/${demo}.tsx 不存在`);
  const files = globSync(`${dir}/demo/*.tsx`, { cwd: root }).map((path) => basename(path, '.tsx'));
  for (const demo of files)
    if (!imported.has(demo) && !new RegExp(`\\./demo/${demo}\\b`).test(text))
      report(`demo/${demo}.tsx 没有被页面用到`);
}

if (problems.length) {
  console.log(`组件文档页有 ${problems.length} 处不合模板：\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`组件文档页的结构都对：${pages.length} 页`);
