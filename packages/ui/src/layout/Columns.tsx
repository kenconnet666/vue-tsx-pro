/**
 * 多栏布局（CSS 多列）：各项从上往下排满一栏再排下一栏，一项不拆开；栏数按最小栏宽自动定，不需要断点。
 *
 *   <Columns minColumnWidth="30rem" maxColumns={2} gap="xl">
 *     <ColumnsItem>…</ColumnsItem>
 *     <ColumnsItem span="all">跨所有栏：排在它前后的两段各自分栏</ColumnsItem>
 *   </Columns>
 *
 * 和 Grid 的区别：Grid 按行对齐（同一行等高、一行排满再下一行），Columns 各栏各自往下排——高矮不一的卡片、
 * 文档的各节放得紧凑，读的顺序是先左栏再右栏。自己有元素的组件（文档页的一节是 section）用 useColumnsItem()
 * 拿到同样的样式，不用再包一层 ColumnsItem。
 *
 * 一个元素一个组件（COMPONENTS.md §1）：Columns、ColumnsItem 是 div；其他语义容器用 createColumns、createColumnsItem 生成。
 */
import { _component, createContext, type TsxComponent } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css, type SxStyles } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { t } from '../config/theme/tokens';
import { mergeAttrs, type PartProps } from '../utils/props';
import { listRole, listStyles, type LayoutTag, type Space } from '../utils/style/styles';

/** 多栏布局的选项，Columns 与 createColumns 生成的组件共用 */
export interface ColumnsOptions {
  /** 每栏的最小宽度（CSS 长度），默认 '20rem'：放得下几栏就排几栏，比它窄时只有一栏 */
  minColumnWidth?: string;
  /** 最多几栏；默认不限 */
  maxColumns?: number;
  /** 栏与栏、上下两项之间的间距：间距档位，或任意 CSS 长度（文档的各节之间比档位大）；默认 lg */
  gap?: Space | (string & {});
  children?: VNodeChild;
}

/** 栏里一项的选项，ColumnsItem 与 createColumnsItem 生成的组件共用 */
export interface ColumnsItemOptions {
  /** 'all'：跨所有栏（长代码、大表格），排在它前后的内容各自分栏 */
  span?: 'all';
  children?: VNodeChild;
}

/** Columns 的样式：item、spanAll */
const columnsStyles = css.create({
  // 一项不拆到两栏
  item: { breakInside: 'avoid' },
  spanAll: { columnSpan: 'all' },
});

// 栏宽、栏数、间距是任意值，用动态样式（COMPONENTS.md §4）
/** Columns 的样式：layout、itemGap */
const columnsDynamicStyles = css.create({
  // column-width 不接受百分比（写 min(…, 100%) 整条会被丢掉、只剩栏数）；容器比它窄时本来就缩成一栏、不溢出。
  // 不用负外边距抵掉最后一项的下间距：紧挨分栏处的外边距会被浏览器截掉，负的会把后面的内容拉上来叠住（实际碰到：翻页压在最后一节上）
  layout: (width: string, count: number | 'auto', gap: string) => ({
    columnWidth: width,
    columnCount: count,
    columnGap: gap,
  }),
  // 多列里没有 gap：上下两项的间距由项自己的下外边距给
  itemGap: (gap: string) => ({ marginBlockEnd: gap }),
});

/** 当前所在的多栏布局：项的下间距跟着它的 gap；不在多栏里时为 null（项不加任何样式） */
const ColumnsContext = createContext<{ gap: string } | null>('Columns');

/** 间距档位换成主题变量，其他长度原样 */
function gapValue(gap: Space | (string & {})): string {
  if (gap === 'none') return '0px';
  return (t.space as Record<string, string>)[gap] ?? gap;
}

/**
 * 自己有元素、又要放进多栏布局的组件用：返回给这个元素的样式（不拆开、下间距、跨栏）；
 * 不在 Columns 里时返回空，组件照常排。在 setup 里调用，返回的函数在渲染里调用。
 */
export function useColumnsItem(): (span?: 'all') => SxStyles {
  const columns = ColumnsContext.inject(null);
  return (span) =>
    columns
      ? [
          columnsStyles.item,
          columnsDynamicStyles.itemGap(columns.gap),
          span === 'all' && columnsStyles.spanAll,
        ]
      : [];
}

/**
 * 自己是多栏里的一项、里面另起布局的组件用（文档的一行两节）：里面的项不再当成多栏的项（不加下间距、不跨栏）。
 * 在 setup 里调用。
 */
export function useColumnsBoundary(): void {
  ColumnsContext.provide(null);
}

/** 未声明的属性落到元素上：Columns 为 div，createColumns 生成的为给定的标签 */
export type ColumnsProps<Tag extends LayoutTag = 'div'> = PartProps<Tag> & ColumnsOptions;

/** 生成渲染为指定语义标签的多栏布局组件；列表标签（ul、ol）自动去掉圆点并补上 role="list" */
export function createColumns<Tag extends LayoutTag>(
  tag: Tag,
  name: string,
): TsxComponent<ColumnsProps<Tag>> {
  return _component(
    ({
      minColumnWidth = '20rem',
      maxColumns,
      gap = 'lg',
      children,
      ...rest
    }: ColumnsProps<LayoutTag>) => {
      // getter：项在自己的渲染里读，gap 变了跟着重渲染
      ColumnsContext.provide({
        get gap() {
          return gapValue(gap);
        },
      });
      return () => {
        const Tag = tag as LayoutTag;
        const sx = [
          columnsDynamicStyles.layout(minColumnWidth, maxColumns ?? 'auto', gapValue(gap)),
          listRole(tag) && listStyles.reset,
        ];
        return <Tag {...mergeAttrs<LayoutTag>({ sx, role: listRole(tag) }, rest)}>{children}</Tag>;
      };
    },
    { name },
  ) as unknown as TsxComponent<ColumnsProps<Tag>>;
}

/** 多栏布局（div） */
export const Columns = createColumns('div', 'Columns');

/** 未声明的属性落到元素上：ColumnsItem 为 div，createColumnsItem 生成的为给定的标签 */
export type ColumnsItemProps<Tag extends LayoutTag = 'div'> = PartProps<Tag> & ColumnsItemOptions;

/** 生成栏里一项的组件：不拆开、跨栏 */
export function createColumnsItem<Tag extends LayoutTag>(
  tag: Tag,
  name: string,
): TsxComponent<ColumnsItemProps<Tag>> {
  return _component(
    ({ span, children, ...rest }: ColumnsItemProps<LayoutTag>) => {
      const item = useColumnsItem();
      return () => {
        const Tag = tag as LayoutTag;
        return <Tag {...mergeAttrs<LayoutTag>({ sx: item(span) }, rest)}>{children}</Tag>;
      };
    },
    { name },
  ) as unknown as TsxComponent<ColumnsItemProps<Tag>>;
}

/** 多栏布局里的一项（div） */
export const ColumnsItem = createColumnsItem('div', 'ColumnsItem');
