// 文档站巡检：逐页打开组件文档，记下控制台错误、示例在桌面与手机宽度下的横向溢出，并截下每个示例（发布前逐个组件过一遍用）。
// 先开着文档站的开发服务器（pnpm -C apps/docs dev，端口 5174）。结果在 node_modules/.cache/docs-review：report.md 与各示例的截图。
//
//   pnpm -C apps/docs review                         全部组件页，亮色主题截图
//   pnpm -C apps/docs review menu,date-picker        只看某几页（页名或地址前缀，逗号分隔）：其他页的截图与报告条目保留
//   pnpm -C apps/docs review --themes=light,dark --no-shots
//   pnpm -C apps/docs review --columns-only           只量两列示例齐不齐（之后 node scripts/docs/balance-columns.mjs --apply）
//   pnpm -C apps/docs review --jobs=6                 同时量几页（默认 4）
//   pnpm -C apps/docs review input,date --compact      紧凑密度（主题设置缩放到 0.9，同 docs:shot 的 --variant=compact）下量溢出、截图
//
// 溢出：示例区（[data-demo]）的内容比它宽（scrollWidth > clientWidth），或整页出现横向滚动条；手机宽度是 390px。
// 两列不齐：1920 宽时并排的两列示例（apps/docs/src/site/Examples.tsx）底边差得多、挪一下能明显变齐时报出挪法
// （lib/columns.mjs）；`node scripts/docs/balance-columns.mjs` 照着报告改各页的 docs.tsx。

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { requireFrom, root } from '../lib/repo.mjs';
import { bestMove } from './lib/columns.mjs';

// playwright 装在 host-demo（浏览器测试）里
const { chromium } = requireFrom('apps/host-demo')('playwright');
const args = process.argv.slice(2);
const option = (name, fallback) =>
  args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
// 页面写名字（button、date-picker）或地址；Git Bash 会把 / 开头的参数改写成 Windows 路径，所以只取 /components/ 之后的部分
const only = args.find((arg) => !arg.startsWith('--'));
const prefixes = (only ?? '')
  .split(',')
  .map((item) => `/components/${item.split('/components/').pop().replace(/^\//, '')}`);
const themes = option('themes', 'light').split(',');
const origin = option('origin', 'http://localhost:5174');
const shots = !args.includes('--no-shots');
// --columns-only：只量两列齐不齐（balance-columns.mjs 用），不看控制台、溢出，不截图
const columnsOnly = args.includes('--columns-only');
// 同时量几页：开发服务器首次编译一页要等很久，并发时这些等待叠在一起
const jobs = Math.max(1, Number(option('jobs', '4')));
const dir = join(root, 'node_modules/.cache/docs-review');
// 全量巡检从空目录开始；只看某几页时保留别的页，这几页的截图换新、报告条目替换
if (!only) rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const reportFile = join(dir, 'report.json');
const previous = only && existsSync(reportFile) ? JSON.parse(readFileSync(reportFile, 'utf8')) : [];

const browser = await chromium.launch();
const compact = args.includes('--compact');

/** 浏览器上下文；--compact 时文档站的主题设置（主题编辑器同一份）缩放到 0.9，整页按紧凑渲染 */
async function newContext(options) {
  const context = await browser.newContext(options);
  if (compact)
    // 初始化脚本也在页面里的 iframe 里跑：只在顶层写（sandbox 的 iframe 读 localStorage 会抛错）
    await context.addInitScript(() => {
      if (window === window.top)
        localStorage.setItem('vue-tsx-pro-theme-settings', JSON.stringify({ scaling: 0.9 }));
    });
  return context;
}

/** 侧栏里的组件页地址，按侧栏的顺序 */
async function pagePaths() {
  const page = await browser.newPage();
  await page.goto(`${origin}/`);
  await page.waitForFunction(() => document.querySelector('nav a[href^="/components/"]'), null, {
    timeout: 120_000,
  });
  const paths = await page.evaluate(() => [
    ...new Set(
      [...document.querySelectorAll('nav a[href^="/components/"]')].map(
        (a) => a.getAttribute('href').split('#')[0],
      ),
    ),
  ]);
  await page.close();
  return paths.filter((path) => prefixes.some((prefix) => path.startsWith(prefix)));
}

/**
 * 打开一页、滚一遍让推迟渲染的示例都出来；scroll=false 时不滚（视口高到装得下整页，示例一次全在视口里）
 */
async function open(context, path, scroll = true) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  // 开发服务器热更新会整页刷新（边改代码边巡检时）：滚到一半页面没了就重来，最多三次
  for (let attempt = 1; ; attempt++) {
    try {
      await page.goto(`${origin}${path}`);
      await page.waitForFunction(() => document.querySelector('main h1'), null, {
        timeout: 120_000,
      });
      if (scroll)
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 600) {
            window.scrollTo(0, y);
            await new Promise((resolve) => setTimeout(resolve, 50));
          }
          window.scrollTo(0, 0);
        });
      await page.waitForTimeout(scroll ? 600 : 300);
      return { page, errors };
    } catch (error) {
      if (attempt >= 3 || !/context was destroyed|navigat/i.test(String(error))) throw error;
    }
  }
}

/** 横向溢出的示例（id）与整页是否横向滚动 */
const overflow = (page) =>
  page.evaluate(() => ({
    page: document.documentElement.scrollWidth > window.innerWidth + 1,
    examples: [...document.querySelectorAll('[data-demo]')]
      .filter((demo) => demo.scrollWidth > demo.clientWidth + 1)
      .map((demo) => demo.closest('section')?.querySelector('h2[id]')?.id ?? '?'),
  }));

/** 并排的两列示例：各列的示例（id 与高度）与上下两个示例的间距，交给 lib/columns.mjs 的 bestMove */
const columns = (page) =>
  page.evaluate(() => {
    const found = [];
    for (const grid of document.querySelectorAll('[data-example-columns]')) {
      const narrow = [...grid.children].filter(
        (child) => child.getAttribute('data-example-column') === '',
      );
      // 同一行的两列（中间可能隔着占满整行的宽示例）；窄屏时上下排，不看
      for (let index = 0; index + 1 < narrow.length; index += 2) {
        const [left, right] = [narrow[index], narrow[index + 1]];
        if (Math.abs(left.getBoundingClientRect().top - right.getBoundingClientRect().top) > 1)
          continue;
        const items = (column) =>
          [...column.children].map((section) => ({
            id: section.querySelector('h2[id]')?.id ?? '?',
            height: Math.round(section.getBoundingClientRect().height),
          }));
        const sections = [...left.children];
        const gap =
          sections.length > 1
            ? sections[1].getBoundingClientRect().top - sections[0].getBoundingClientRect().bottom
            : 0;
        found.push({ left: items(left), right: items(right), gap: Math.round(gap) });
      }
    }
    return found;
  });

const results = [];
const paths = await pagePaths();
// 写错页名（或 PowerShell 把逗号分隔的参数拆成了几个，要加引号）时说一声，不要闷声写一份空报告
if (!paths.length) {
  console.error(`没有匹配的组件页：${only ?? ''}（多页用逗号分隔；PowerShell 里要加引号）`);
  process.exit(1);
}
/** 巡检一页：桌面（各主题）、1920 宽的两列、手机宽度 */
async function reviewPage(path) {
  const name = path.replace('/components/', '');
  const result = { path, errors: [], desktop: null, mobile: null };
  for (const theme of columnsOnly ? [] : themes) {
    const context = await newContext({ viewport: { width: 1280, height: 900 } });
    await context.addInitScript((value) => {
      if (window === window.top) localStorage.setItem('vue-tsx-pro-theme', value);
    }, theme);
    const { page, errors } = await open(context, path);
    if (theme === themes[0]) result.desktop = await overflow(page);
    if (shots && theme === themes[0]) {
      for (const file of readdirSync(dir))
        if (file.startsWith(`${name}--`)) rmSync(join(dir, file));
    }
    if (shots) {
      // 文档站的顶栏是粘性的，元素截图滚动拼接时会盖住卡片上沿；截图前让它随页面滚走
      await page.evaluate(() =>
        document.querySelector('header')?.style.setProperty('position', 'relative'),
      );
      const ids = await page.evaluate(() =>
        [...document.querySelectorAll('main section > h2[id]')]
          .filter((heading) => heading.parentElement.querySelector('[data-demo]'))
          .map((heading) => heading.id),
      );
      for (const id of ids) {
        const card = page.locator(`[id="${id}"]`).locator('xpath=..');
        await card.scrollIntoViewIfNeeded();
        await page.waitForTimeout(150);
        await card.screenshot({ path: join(dir, `${name}--${id}--${theme}.png`) });
      }
    }
    result.errors.push(...errors.map((error) => `${theme}: ${error}`));
    await context.close();
  }
  // 两列只在宽屏并排（内容区至少 54rem，去掉侧栏与本页目录）：按 1920 宽量
  // 视口高到装得下整页：推迟渲染的示例一次都出来，不用滚（两列只看宽度，高度不影响排版）
  const wide = await newContext({ viewport: { width: 1920, height: 12_000 } });
  // 不齐的才记下：两列的示例与建议的挪法（balance-columns.mjs 照着改代码）
  result.columns = (await columns((await open(wide, path, false)).page))
    .map((pair) => ({ ...pair, move: bestMove(pair) }))
    .filter((pair) => pair.move);
  await wide.close();
  if (columnsOnly) return result;
  // 手机宽度只量溢出，不截图
  const mobile = await newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const { page, errors } = await open(mobile, path);
  result.mobile = await overflow(page);
  result.errors.push(...errors.map((error) => `mobile: ${error}`));
  await mobile.close();
  return result;
}

/** 开发服务器热更新会整页刷新（边改代码边巡检时）：量到一半页面没了就整页重来，最多三次 */
async function reviewWithRetry(path) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await reviewPage(path);
    } catch (error) {
      if (attempt >= 3 || !/context was destroyed|navigat|Target page.*closed/i.test(String(error)))
        throw error;
    }
  }
}

// 几页并发；结果按侧栏顺序放，进度按完成的先后打
let next = 0;
let done = 0;
const ordered = [];
await Promise.all(
  Array.from({ length: Math.min(jobs, paths.length) }, async () => {
    while (next < paths.length) {
      const index = next++;
      const result = await reviewWithRetry(paths[index]);
      ordered[index] = result;
      report(++done, result);
    }
  }),
);
results.push(...ordered);

function report(count, result) {
  const { path } = result;
  const flags = [
    result.errors.length && `${result.errors.length} 个错误`,
    result.desktop?.examples.length && `桌面溢出 ${result.desktop.examples.join(',')}`,
    result.columns?.length && `两列不齐 ${result.columns.length} 处`,
    result.mobile?.page && '手机整页横滚',
    result.mobile?.examples.length && `手机溢出 ${result.mobile.examples.join(',')}`,
  ].filter(Boolean);
  console.log(`[${count}/${paths.length}] ${path}${flags.length ? '  ⚠ ' + flags.join('；') : ''}`);
}
await browser.close();

const lines = ['# 文档站巡检', '', `${results.length} 页，主题 ${themes.join('、')}`, ''];
for (const r of results) {
  const problems = [
    ...r.errors.map((error) => `- 错误：${error.slice(0, 300)}`),
    ...(r.desktop?.page ? ['- 桌面：整页横向滚动'] : []),
    ...(r.desktop?.examples ?? []).map((id) => `- 桌面：示例 ${id} 横向溢出`),
    ...(r.columns ?? []).map(
      ({ move }) =>
        `- 两列不齐（默认左列不短于右列）：左列减右列 ${move.before} px；把 ${move.ids.join('、')}（${move.from === 'left' ? '左' : '右'}列）挪到另一列末尾后 ${move.after} px`,
    ),
    ...(r.mobile?.page ? ['- 手机：整页横向滚动'] : []),
    ...(r.mobile?.examples ?? []).map((id) => `- 手机：示例 ${id} 横向溢出`),
  ];
  if (problems.length) lines.push(`## ${r.path}`, '', ...problems, '');
}
writeFileSync(join(dir, 'report.md'), lines.join('\n'));
writeFileSync(
  reportFile,
  JSON.stringify(
    [
      ...previous.map((entry) => results.find((result) => result.path === entry.path) ?? entry),
      ...results.filter((result) => !previous.some((entry) => entry.path === result.path)),
    ],
    null,
    2,
  ),
);
console.log(`报告与截图在 ${dir}`);
