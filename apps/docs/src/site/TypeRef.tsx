/**
 * API 表里的类型：`Partial<IconProps>`、`PartProps<'span'>` 这类写法里的名字能点、能悬停。
 *
 * - 组件的 Props 类型（站里某一页的 API 小节列了它）：链接到那一节；悬停弹出卡片，列出它的主要属性（按需加载）。
 *   卡片里属性的类型也是 TypeRef：可以接着悬停往下看（Spinner 的 propsIcon → IconProps）。
 * - `PartProps<'span'>`：底层原生元素的属性。悬停列出能写的几类（sx、class、aria-*、事件、这个元素特有的……），
 *   组件管着的（第二个参数去掉的）也标出来；链接到 Styling 指南讲合并规则的一节，卡片里另有 MDN 上这个元素的全部属性。
 * - 其余名字（Radius、keyof ButtonVariants……）原样：可选值已经列在说明里。
 *
 *   <PropsTable props={props} renderType={(prop) => <TypeRef type={prop.type} />} />
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import {
  Code,
  Flex,
  HoverCard,
  Link,
  Small,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from '@zerodep-dev/vue-tsx-pro-ui';
import type { ApiRoot, ComponentApi } from '@zerodep-dev/vue-tsx-pro-ui/docs-kit';
import type { VNodeChild } from 'vue';
import componentPages from 'virtual:doc-pages';
import { kebab } from './nav';

/** 一个能点的类型名：链接到哪、怎么取它的 API */
interface TypeTarget {
  href: string;
  load: () => Promise<{ default: ComponentApi }>;
}

/** 讲部件属性的那一节 */
const PART_PROPS_HREF = '/guide/styling#parts';

/** 类型名 → 站里列出它的 API 小节；同一个类型列在几页时取第一页 */
const targets = new Map<string, TypeTarget>();
for (const page of componentPages)
  for (const [name, load] of Object.entries(page.apis))
    if (!targets.has(name))
      targets.set(name, { href: `/components/${kebab(page.name)}#api-${name}`, load });

/** 卡片里最多列几个属性 */
const PREVIEW_COUNT = 8;

/** 各元素特有的常用属性（全部的见 MDN）；没列的元素只有通用的几类 */
const ELEMENT_ATTRIBUTES: Readonly<Record<string, readonly string[]>> = {
  a: ['href', 'target', 'rel', 'download'],
  button: ['type', 'disabled', 'name', 'value'],
  img: ['src', 'alt', 'width', 'height', 'loading'],
  input: ['type', 'value', 'name', 'placeholder', 'disabled'],
  textarea: ['rows', 'placeholder', 'name', 'disabled'],
  select: ['name', 'multiple', 'disabled'],
  label: ['for'],
  form: ['action', 'method', 'novalidate'],
  ol: ['start', 'reversed'],
  td: ['colspan', 'rowspan'],
  th: ['colspan', 'rowspan', 'scope'],
  time: ['datetime'],
  video: ['src', 'poster', 'controls', 'autoplay', 'muted', 'loop'],
  iframe: ['src', 'title', 'allow', 'loading'],
  canvas: ['width', 'height'],
  svg: ['viewBox', 'width', 'height', 'fill', 'stroke'],
  path: ['d', 'fill', 'stroke'],
  circle: ['cx', 'cy', 'r', 'fill', 'stroke'],
  rect: ['x', 'y', 'width', 'height', 'rx'],
  line: ['x1', 'y1', 'x2', 'y2', 'stroke'],
  g: ['transform', 'fill', 'stroke'],
  text: ['x', 'y', 'dx', 'dy', 'text-anchor'],
};

/** SVG 元素：MDN 的地址不同 */
const SVG_TAGS = new Set([
  'svg',
  'path',
  'circle',
  'rect',
  'line',
  'g',
  'text',
  'polyline',
  'polygon',
  'ellipse',
]);

/** 任何元素都能写的几类 */
const COMMON_ATTRIBUTES: readonly (readonly [string, string])[] = [
  ['sx', '样式：css.create 的样式，可以写数组与条件；和组件自己的样式合并'],
  ['class · style', '原生的 class 与 style，同样合并'],
  ['id · title · tabindex', '通用的 HTML 属性'],
  ['role · aria-*', '无障碍'],
  ['data-*', '自己的标记：测试、全局样式用来选中'],
  ['onClick · onKeydown', '事件（Vue 的 onXxx 写法），和组件自己的处理一起调用'],
];

const mdnHref = (tag: string) =>
  SVG_TAGS.has(tag)
    ? `https://developer.mozilla.org/zh-CN/docs/Web/SVG/Element/${tag}`
    : `https://developer.mozilla.org/zh-CN/docs/Web/HTML/Element/${tag}`;

/** 类型里的 `PartProps<'span'>`、`PartProps<'div', 'id' | 'popover'>`、`PartProps<'button', ButtonManaged>` */
const PART_PROPS = /(PartProps<'[\w-]+'(?:,[^>]+)?>)/;

/** `PartProps<'div', 'id' | 'popover'>` → 元素与去掉的属性；第二个参数是别名时原样列出别名 */
function parsePartProps(text: string): ApiRoot {
  const [, element = 'div', rest = ''] = /^PartProps<'([\w-]+)'(?:,\s*(.+))?>$/.exec(text) ?? [];
  const literals = [...rest.matchAll(/'([^']+)'/g)].map((match) => match[1]!);
  return { element, managed: literals.length ? literals : rest ? [rest.trim()] : [] };
}

const styles = css.create({
  type: { color: '_codeType' },
  card: { maxWidth: '28rem' },
  /** 原生属性那张卡片里有表格：给定宽度（表格外层的滚动区域不撑开按内容收缩的面板） */
  wide: { width: 'min(32rem, calc(100vw - 2em))', maxWidth: 'none' },
  names: { whiteSpace: 'nowrap' },
  /** 属性名一列收到内容宽，剩下的给说明 */
  namesCell: { width: '1%' },
});

/** 悬停卡片的触发链接 */
const hoverLink = (href: string, name: string) => (props: object) => (
  <Link {...props} href={href} underline="hover">
    {name}
  </Link>
);

/** 一个组件 Props 类型的链接与悬停卡片 */
const TypeName = _component(({ name, target }: { name: string; target: TypeTarget }) => {
  let api = _state.raw<ComponentApi | null>(null);
  let failed = _state(false);
  const load = () => {
    if (api || failed) return;
    target
      .load()
      .then((module) => (api = module.default))
      .catch(() => (failed = true));
  };
  return () => (
    <HoverCard
      trigger={hoverLink(target.href, name)}
      onOpenChange={(open: boolean) => open && load()}
    >
      <Flex direction="column" gap="sm" sx={styles.card}>
        {api ? (
          <>
            <Small weight="semibold">{api.component}</Small>
            {api.description && <Small tone="muted">{api.description}</Small>}
            {api.props
              .filter((prop) => prop.kind !== 'content')
              .slice(0, PREVIEW_COUNT)
              .map((prop) => (
                <Small key={prop.name}>
                  <Code>{prop.name}</Code> <TypeRef type={prop.type} />
                </Small>
              ))}
            <Link href={target.href} underline="hover">
              <Small>全部属性（{api.props.length}）</Small>
            </Link>
          </>
        ) : failed ? (
          <Small tone="muted">没取到 {name} 的属性</Small>
        ) : (
          <Spinner size="sm" label={`读取 ${name}`} />
        )}
      </Flex>
    </HoverCard>
  );
});

/** 一行：几个属性名、说明 */
const attributeRow = (names: string, description: string) => (
  <TableRow key={names}>
    <TableCell sx={styles.namesCell}>
      <Code sx={styles.names}>{names}</Code>
    </TableCell>
    <TableCell>{description}</TableCell>
  </TableRow>
);

/** ElementAttrs 的属性 */
export interface ElementAttrsProps extends ApiRoot {
  /** 触发链接的文字，默认 `<button>` 这样的元素名 */
  label?: string;
}

/** 底层原生元素能写的属性：链接到合并规则，悬停列出几类属性与组件管着的 */
export const ElementAttrs = _component(
  ({ element: tag, managed, label }: ElementAttrsProps) =>
    () => {
      const own = ELEMENT_ATTRIBUTES[tag]?.filter((name) => !managed.includes(name));
      const element = `<${tag}>`;
      return (
        <HoverCard trigger={hoverLink(PART_PROPS_HREF, label ?? element)} sx={styles.wide}>
          <Flex direction="column" gap="sm">
            <Small weight="semibold">
              原生 <Code>{element}</Code> 的属性，加上 <Code>sx</Code>
            </Small>
            <Table density="compact" variant="ghost" aria-label={`${element} 能写的属性`}>
              <TableBody>
                {COMMON_ATTRIBUTES.map(([names, description]) => attributeRow(names, description))}
                {own?.length && attributeRow(own.join(' · '), `${element} 特有的常用属性`)}
                {managed.length > 0 &&
                  attributeRow(managed.join(' · '), '组件管着：类型里去掉了，写了会报错')}
              </TableBody>
            </Table>
            <Flex gap="md" wrap>
              <Link href={PART_PROPS_HREF} underline="hover">
                <Small>怎么合并</Small>
              </Link>
              <Link href={mdnHref(tag)} external underline="hover">
                <Small>MDN：{element} 的全部属性</Small>
              </Link>
            </Flex>
          </Flex>
        </HoverCard>
      );
    },
);

/** 类型里的 `PartProps<'span'>`：PartProps 这个名字悬停看属性，尖括号里的原样 */
const PartPropsRef = _component(({ text }: { text: string }) => () => (
  <>
    <ElementAttrs {...parsePartProps(text)} label="PartProps" />
    {text.slice('PartProps'.length)}
  </>
));

/** 组件的 Props 类型名拆出来做成 TypeName，其余原样 */
const linkNames = (text: string): VNodeChild[] =>
  text.split(/(\b[A-Z][A-Za-z0-9]*\b)/).map((part, index) => {
    const target = index % 2 === 1 ? targets.get(part) : undefined;
    return target ? <TypeName key={index} name={part} target={target} /> : part;
  });

/** 类型那一格 */
export const TypeRef = _component(({ type }: { type: string }) => () => (
  <Code sx={styles.type}>
    {type
      .split(PART_PROPS)
      .map((part, index) =>
        index % 2 === 1 ? <PartPropsRef key={index} text={part} /> : linkNames(part),
      )}
  </Code>
));
