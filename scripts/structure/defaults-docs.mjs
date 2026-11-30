/**
 * 选项的默认值写了两遍：Options 接口里的 `@default`（文档、悬停看的）与 useComponent 的第三个参数（组件真正用的）。
 * 这里逐个组件比对两边，对不上的列出来，时间一长也不会文档写一个、行为是另一个。
 *
 *   node scripts/structure/defaults-docs.mjs          有对不上的时以非零退出（CI 与 pnpm check 用）
 *   node scripts/structure/defaults-docs.mjs --fix    没写 @default 的按组件用的值补上（写错的仍要人来判断哪边对）
 *
 * 只比字面量（数字、字符串、布尔、null、字面量数组与它们的简单表达式）；fallback 里写的是常量名（DEFAULT_SPEEDS）的跳过。
 * fallback 里有、接口里没写 @default 的也报：默认值要写进文档。
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { root } from '../lib/repo.mjs';

const SRC = join(root, 'packages/ui/src');

/** 取 text 里从 open 位置开始、括号配对的一段（含两端） */
function balanced(text, open) {
  const pairs = { '(': ')', '{': '}', '[': ']' };
  const stack = [];
  let quote = null;
  for (let i = open; i < text.length; i++) {
    const char = text[i];
    if (quote) {
      if (char === '\\') i++;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"' || char === '`') quote = char;
    else if (pairs[char]) stack.push(pairs[char]);
    else if (char === stack.at(-1)) {
      stack.pop();
      if (!stack.length) return text.slice(open, i + 1);
    }
  }
  return '';
}

/** 对象字面量的顶层键值：`{ a: 1, b: 'x' }` → [['a', '1'], ['b', "'x'"]] */
function entries(object) {
  const body = object.slice(1, -1);
  const result = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  const parts = [];
  for (let i = 0; i < body.length; i++) {
    const char = body[i];
    if (quote) {
      if (char === '\\') i++;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"' || char === '`') quote = char;
    else if ('([{'.includes(char)) depth++;
    else if (')]}'.includes(char)) depth--;
    else if (char === ',' && depth === 0) {
      parts.push(body.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(body.slice(start));
  for (const part of parts) {
    const match = part.trim().match(/^(\w+)\s*:\s*([\s\S]+)$/);
    if (match) result.push([match[1], match[2].trim()]);
  }
  return result;
}

/** 写法不同、值相同的统一：引号、空白、数字分隔符 */
const normalize = (value) =>
  value
    .replace(/"/g, "'")
    .replace(/\s+/g, '')
    .replace(/(\d)_(\d)/g, '$1$2')
    .replace(/,([\]}])/g, '$1');

/** 只比字面量：常量名、函数调用、模板字符串跳过 */
const literal = (value) =>
  /^[\s\d.+\-*/'"[\],()a-z]*$/i.test(value) &&
  !/^[A-Z_]{2,}$/.test(value) &&
  !/\w\(/.test(value) &&
  !/^[a-zA-Z]\w*$/.test(value.replace(/^(true|false|null|undefined)$/, '1'));

/**
 * 文件里各 Options 接口的成员 → @default 的写法，连同注释在文件里的位置（补 @default 时改它）
 */
function documentedDefaults(text) {
  const map = new Map();
  for (const match of text.matchAll(/export interface (\w+Options)\b[^{]*\{/g)) {
    const open = match.index + match[0].length - 1;
    const body = balanced(text, open);
    for (const member of body.matchAll(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*(\w+)\??\s*:/g)) {
      const fallback = member[1].match(/@default\s+(.+?)\s*(?:\n|$)/);
      const comment = {
        start: open + member.index,
        text: member[0].slice(0, member[0].indexOf('*/') + 2),
      };
      // 同一个文件里别的 Options（布局函数的 SankeyLayoutOptions）可能有同名的成员：写了 @default 的优先
      if (fallback)
        map.set(member[2], { value: fallback[1].replace(/\s*\*\s*$/, '').trim(), comment });
      else if (!map.has(member[2])) map.set(member[2], { value: undefined, comment });
    }
  }
  return map;
}

/** 给一段成员注释加上 @default：单行的改成多行，缩进跟着注释所在的行 */
function withDefault(text, comment, value) {
  const lineStart = text.lastIndexOf('\n', comment.start) + 1;
  const indent = text.slice(lineStart, comment.start).match(/^\s*/)[0];
  const inner = comment.text.slice(3, -2);
  if (!inner.includes('\n')) {
    return `/**\n${indent} * ${inner.trim()}\n${indent} * @default ${value}\n${indent} */`;
  }
  return `${comment.text.slice(0, -2).replace(/\s*$/, '')}\n${indent} * @default ${value}\n${indent} */`;
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (name === '.test' || name === 'node_modules') continue;
    if (statSync(path).isDirectory()) walk(path, files);
    else if (/\.tsx?$/.test(name)) files.push(path);
  }
  return files;
}

const fix = process.argv.includes('--fix');
const problems = [];
for (const file of walk(SRC)) {
  const text = readFileSync(file, 'utf8');
  if (!text.includes('useComponent(')) continue;
  const documented = documentedDefaults(text);
  /** 要补的 @default：注释的位置 → 新的注释 */
  const patches = new Map();
  for (const call of text.matchAll(/useComponent\(/g)) {
    const args = balanced(text, call.index + call[0].length - 1);
    // 第三个参数：第二个参数（箭头函数）之后的对象字面量
    const third = args.match(
      /=>\s*(?:\(\s*\{[\s\S]*?\}\s*\)|\{\s*\})\s*,\s*(\{[\s\S]*\})\s*,?\s*\)$/,
    );
    if (!third) continue;
    const fallback = balanced(third[1], 0);
    for (const [key, value] of entries(fallback)) {
      if (!literal(value)) continue;
      if (!documented.has(key)) continue;
      const { value: doc, comment } = documented.get(key);
      const where = relative(root, file).replaceAll('\\', '/');
      if (doc === undefined) {
        if (fix) patches.set(comment.start, { comment, text: withDefault(text, comment, value) });
        else problems.push(`${where}：${key} 的默认值 ${value} 没写进 @default`);
      } else if (normalize(doc) !== normalize(value))
        problems.push(`${where}：${key} 的 @default 写的是 ${doc}，组件用的是 ${value}`);
    }
  }
  if (patches.size) {
    // 从后往前改：前面的位置不变
    let next = text;
    for (const [start, patch] of [...patches].sort((a, b) => b[0] - a[0]))
      next = next.slice(0, start) + patch.text + next.slice(start + patch.comment.text.length);
    writeFileSync(file, next);
    console.log(`补了 ${patches.size} 处：${relative(root, file).replaceAll('\\', '/')}`);
  }
}

if (problems.length) {
  console.error(
    `选项的 @default 与组件真正用的默认值对不上（共 ${problems.length} 处）：\n${problems.join('\n')}`,
  );
  process.exit(1);
}
console.log('选项的 @default 与组件的默认值一致');
