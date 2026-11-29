/**
 * 生成组件库的入口：主入口 packages/ui/src/index.ts 与带目录的子路径的 index.ts（charts/、three/、docs-kit/…）。
 * 逐个模块读出导出的声明写成 export 语句；组件库的工具都对外导出（方便使用方定制），模块里写了 export 的就进入口，不再手写。
 *
 * - 有哪些入口以 packages/ui/package.json 的 exports 为准（唯一的登记处）：
 *   - `<目录>/index.ts` 的子路径收这个目录里的全部模块：文件开头的说明保留，export 语句重新生成；
 *   - 单个文件的子路径（shiki、vue-router、tokens、vars）就是模块本身，不进主入口（ALSO_IN_MAIN 除外）；
 *   - 主入口收其余模块，按目录分组，新目录要在 GROUPS 里登记标题；
 * - 跳过测试（.test/）；没有导出、只有 declare module 的模块（token-names.ts）写成副作用导入，产物的类型声明才带上它；
 * - 两个模块导出了同一个名字时报错并列出位置（所有入口一起算）：改成全局唯一的名字（COMPONENTS.md §4）。
 *
 * 用法：node scripts/exports/generate.mjs [--check]
 *   --check 只比较不写入，生成结果与仓库里的文件不一致时以非零退出（CI 用）
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import prettier from 'prettier';
import {
  SyntaxKind,
  isExportAssignment,
  isExportDeclaration,
  isInterfaceDeclaration,
  isModuleDeclaration,
  isTypeAliasDeclaration,
  isVariableStatement,
} from 'typescript/ast';
import { parseSource, root, uiEntries } from '../lib/repo.mjs';

const src = join(root, 'packages/ui/src');

/** 单个文件的子路径里，导出也进主入口的：值是进主入口的名字，null 是全部 */
const ALSO_IN_MAIN = new Map([
  // theme-boot 另设子路径只是为了在 Node 里不带上样式引擎也能导入
  ['config/theme/boot.ts', null],
  // tokens 子路径收各组变量；主入口只要组合好的 t
  ['config/theme/tokens.ts', ['t']],
]);

/** 主入口的目录 → 分组标题，也是入口里各组的顺序 */
const GROUPS = [
  ['base', '基础：文字、图标、链接、按钮家族、标记、代码、加载'],
  ['layout', '布局'],
  ['display', '展示'],
  ['display/data', '展示：数据与数值（描述列表、对比、统计、仪表、小图、JSON）'],
  ['display/media', '展示：图片、视频、嵌入、轮播、二维码、头像、水印'],
  ['display/list', '展示：条目、虚拟列表、树、时间线、清单、排序'],
  ['display/disclosure', '展示：折叠与展开'],
  ['feedback', '反馈：进度、骨架、提示条、通知、空状态、结果'],
  ['overlay', '浮层：对话框、抽屉、弹出层、提示、菜单、引导'],
  ['navigation', '导航'],
  ['input', '输入：控件外壳、组合、条件构造器、曲线、轨道'],
  ['input/text', '输入：文字与数字'],
  ['input/choice', '输入：勾选、单选、开关、切换组、评分、滑块'],
  ['input/select', '输入：选择框、列表框、级联、树选择、穿梭框'],
  ['input/people', '输入：人员与组织'],
  ['input/color', '输入：颜色与渐变'],
  ['input/media', '输入：文件、上传、裁剪、标注、签名'],
  ['date', '日期：日历、分段输入、日期与时间选择'],
  ['form', '表单：字段、校验'],
  ['table', '表格'],
  ['config', '配置：Provider、createUi、组件默认值'],
  [
    'config/theme',
    '主题；tokens 的变量按组从 t 取（t.space.md），也可以从 @zerodep-dev/vue-tsx-pro-ui/tokens 直接导入各组',
  ],
  ['config/lang', '语言与格式化'],
  ['utils', '工具：部件属性的合并'],
  ['utils/style', '工具：档位、字号、色调、过渡等共用样式'],
  ['utils/dom', '工具：焦点、漫游焦点、弹层、定位、拖动、波纹、路由链接、快捷键、剪贴板、虚拟滚动'],
  ['utils/data', '工具：比较与匹配、相等、选择、分页、文字、数值、日期'],
  [
    'utils/request',
    '工具：请求（HttpClient、createHttpClient、scopeHttp、useRequest、useInfiniteList）',
  ],
  ['utils/qr', '工具：二维码编码（encodeQr）'],
  ['utils/motion', '工具：JS 动画与动效'],
];

const entries = uiEntries().filter((entry) => entry.source !== 'index.ts');
/** 带目录的子路径：charts、three… */
const subpathDirs = entries
  .filter((entry) => entry.source.endsWith('/index.ts'))
  .map((entry) => entry.source.slice(0, -'/index.ts'.length));
/** 单个文件的子路径：不进主入口 */
const subpathFiles = new Set(
  entries
    .map((entry) => entry.source)
    .filter((source) => !source.endsWith('/index.ts') && !ALSO_IN_MAIN.has(source)),
);

const toPath = (file) => relative(src, file).split('\\').join('/');

/** dir 下的模块（不含测试、入口文件与 skip 里的目录） */
function modules(dir, skip = new Set()) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory())
      return entry.name === '.test' || skip.has(toPath(path)) ? [] : modules(path, skip);
    const isModule = /\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts');
    return isModule && entry.name !== 'index.ts' ? [path] : [];
  });
}

const isExported = (node) => node.modifiers?.some((m) => m.kind === SyntaxKind.ExportKeyword);

/** 一个模块导出的名字：values 与 types 分开（类型写成 `type X`） */
function exportsOf(file) {
  const text = readFileSync(file, 'utf8');
  const source = parseSource(file, text);
  const values = [];
  const types = [];
  let declaresModule = false;
  for (const node of source.statements) {
    if (isModuleDeclaration(node)) declaresModule = true;
    if (isExportAssignment(node)) throw new Error(`${file}：不要用 export default，入口按名字导出`);
    // `export {}` 只是把文件标成模块
    const empty =
      isExportDeclaration(node) &&
      !node.moduleSpecifier &&
      node.exportClause?.elements.length === 0;
    if (isExportDeclaration(node) && !empty)
      throw new Error(`${file}：模块里不要再转出别处的导出，入口直接从原模块导出`);
    if (!isExported(node)) continue;
    // 文档注释里写了 @internal 的：模块之间要用，但不是给使用方的（合并配置的内部件），不进入口
    if (/@internal\b/.test(text.slice(node.pos, node.getStart(source)))) continue;
    if (isVariableStatement(node)) {
      values.push(...node.declarationList.declarations.map((d) => d.name.getText(source)));
    } else if (isInterfaceDeclaration(node) || isTypeAliasDeclaration(node)) {
      types.push(node.name.text);
    } else if (node.name) {
      values.push(node.name.text);
    }
  }
  // 函数重载是同一个名字的几条声明：只算一次
  return { values: [...new Set(values)], types, declaresModule };
}

const byName = (a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }) || a.localeCompare(b);

/** 名字 → 导出它的模块：所有入口一起算，查重名 */
const owners = new Map();

/** 一个模块在入口里的那一行（入口在 entryDir 下），only 给了时只导出这些名字；没有导出时为 undefined */
function exportLine(file, entryDir, only) {
  const all = exportsOf(file);
  const pick = (names) => (only ? names.filter((name) => only.includes(name)) : names);
  const values = pick(all.values);
  const types = pick(all.types);
  const { declaresModule } = all;
  for (const name of [...values, ...types]) {
    owners.set(name, [...(owners.get(name) ?? []), toPath(file)]);
  }
  const specifier =
    './' +
    relative(entryDir, file)
      .split('\\')
      .join('/')
      .replace(/\.tsx?$/, '');
  if (values.length + types.length === 0) {
    return declaresModule ? `import '${specifier}';` : undefined;
  }
  const names = [...values.sort(byName), ...types.sort(byName).map((name) => `type ${name}`)];
  return `export { ${names.join(', ')} } from '${specifier}';`;
}

function mainEntry() {
  const groups = new Map(GROUPS.map(([dir]) => [dir, []]));
  const skip = new Set(subpathDirs);
  for (const file of modules(src, skip).sort()) {
    const path = toPath(file);
    if (subpathFiles.has(path)) continue;
    const dir = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '.';
    if (!groups.has(dir))
      throw new Error(
        `${path}：目录 ${dir} 没有在 scripts/exports/generate.mjs 的 GROUPS 里登记标题`,
      );
    const line = exportLine(file, src, ALSO_IN_MAIN.get(path));
    if (line) groups.get(dir).push(line);
  }
  const body = GROUPS.filter(([dir]) => groups.get(dir).length)
    .map(([dir, title]) => `// ${title}\n${groups.get(dir).join('\n')}`)
    .join('\n\n');
  return `// 由 pnpm -C packages/ui exports（scripts/exports/generate.mjs）生成，不要手改：模块里加了导出后重新生成\n\n${body}\n`;
}

/** 子路径目录的入口：保留文件开头的说明（写明子路径名、怎么导入、为什么不在主入口），export 语句重新生成 */
function subpathEntry(dir) {
  const output = join(src, dir, 'index.ts');
  const header = readFileSync(output, 'utf8').match(/^\/\*\*[\s\S]*?\*\/\n/)?.[0];
  if (!header)
    throw new Error(`${dir}/index.ts：子路径的入口要以说明注释开头（子路径名、怎么导入）`);
  const lines = modules(join(src, dir))
    .sort()
    .map((file) => exportLine(file, dirname(output)))
    .filter(Boolean);
  return `${header}${lines.join('\n')}\n`;
}

const outputs = [
  [join(src, 'index.ts'), mainEntry()],
  ...subpathDirs.map((dir) => [join(src, dir, 'index.ts'), subpathEntry(dir)]),
];

const duplicates = [...owners].filter(([, paths]) => paths.length > 1);
if (duplicates.length) {
  const lines = duplicates.map(([name, paths]) => `  ${name}：${paths.join('、')}`);
  throw new Error(
    `这些名字被多个模块导出，改成全局唯一的名字（COMPONENTS.md §4）：\n${lines.join('\n')}`,
  );
}

const check = process.argv.includes('--check');
for (const [output, generated] of outputs) {
  const config = await prettier.resolveConfig(output);
  const code = await prettier.format(generated, { ...config, filepath: output });
  if (!check) {
    writeFileSync(output, code);
  } else if (readFileSync(output, 'utf8') !== code) {
    console.error(`${toPath(output)} 与生成结果不一致：运行 pnpm -C packages/ui exports 重新生成`);
    process.exitCode = 1;
  }
}
