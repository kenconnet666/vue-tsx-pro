/**
 * 矩形树图：一个总量按层级分块（销售额按区域 → 供应商、费用按科目），块的面积是数值，一眼看出谁占得多。
 *
 *   <TreemapChart
 *     aria-label="采购额构成"
 *     data={savings}
 *     groups={['region', 'supplier']}     // 从外到内的层级
 *     value="amount"
 *     unit="万元"
 *   />
 *
 * 数据是扁平的明细，按 groups 的字段逐级分组（布局见 groupTree、treemapLayout，squarified 算法）；
 * 同一个顶层分组同一种颜色（按色板），里面的块按深浅区分；点图例隐藏一个顶层分组，占比按剩下的算。
 * 块够大时写名字与数值；悬停看路径、数值与占比；读屏的数据表列出每一块。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useLang } from '../config/context';
import { useFormat, type NumericFormat } from '../config/lang/format';
import { Skeleton } from '../feedback/Skeleton';
import { toNumber } from '../utils/data/numeric';
import { elementProps, type PartProps } from '../utils/props';
import { colors, t } from '../config/theme/tokens';
import { svgNumber } from '../utils/data/number';
import { chartTooltip, ChartFrame, useChartValueText, type ChartFrameParts } from './frame';
import {
  ChartTooltipBox,
  chartSvgStyles,
  chartNode,
  chartPointerHit,
  itemPart,
  usePlotArea,
  type ChartItemPart,
  type ChartTip,
  type ChartTooltipParts,
} from './plot';
import { resolveColor, seriesValue, type NumericKey } from './series';
import { useComponent } from '../config/components';

/** 矩形树图自己的部件属性：盖在组件的样式上，几何（位置、尺寸）由组件算；按项给时拿到树上的那个节点 */
export interface TreemapChartParts<T> {
  /** 绘图的 svg */
  propsSvg?: PartProps<'svg'>;
  /** 分组的底色矩形 */
  propsGroup?: ChartItemPart<'rect', TreemapNode<T>>;
  /** 分组的标题（groupLabels 时） */
  propsGroupName?: ChartItemPart<'text', TreemapNode<T>>;
  /** 每条明细的矩形 */
  propsTile?: ChartItemPart<'rect', TreemapNode<T>>;
  /** 矩形里的名字 */
  propsName?: ChartItemPart<'text', TreemapNode<T>>;
  /** 矩形里的数值 */
  propsValue?: ChartItemPart<'text', TreemapNode<T>>;
}

/** TreemapChart 的选项：可以在 createUi / Provider 的 components.TreemapChart.defaults 里统一设置 */
export interface TreemapChartOptions {
  /**
   * 块与块之间、分组四周的空（px）
   * @default 3
   */
  gap?: number;
}

/** 未声明的属性落到外层 div（role="figure"）上；aria-label 是图表的名称 */
export interface TreemapChartProps<T extends object>
  extends
    PartProps<'div', 'role' | 'aria-busy'>,
    ChartFrameParts,
    TreemapChartOptions,
    ChartTooltipParts,
    TreemapChartParts<T> {
  /** 明细 */
  data: readonly T[];
  /** 分组的字段，从外到内（区域、供应商） */
  groups: readonly (keyof T & string)[];
  /** 面积的数值字段 */
  value: NumericKey<T>;
  /** 数值的格式 */
  valueFormat?: NumericFormat;
  /** 单位：显示在左上方，提示框与数据表的数值后面带上 */
  unit?: string;
  /**
   * 绘图区的高度；数字按 px
   * @default 300
   */
  height?: number | string;
  /** 外层分组也写名字（块够大时） */
  groupLabels?: boolean;
  /** 隐藏的顶层分组：点图例时写回，父级可以写 _hiddenGroups={keys} */
  _hiddenGroups?: string[];
  /** 加载中：绘图区显示骨架 */
  loading?: boolean;
  /** 没有数据时显示的内容 */
  empty?: VNodeChild;
  /** 悬停时的提示框，默认 true */
  tooltip?: boolean;
}

/**
 * 矩形树图的配方：部件 svg、content（进场淡入的一层）、group（分组的底）、groupName、tile（叶子的块）、name、value、skeleton。
 * 档位 active：悬停的块描一圈正文色。外层、图例、提示框这些共用的部分见 chartRecipe（components.Chart）
 */
export const treemapChartRecipe = css.recipe({
  name: 'TreemapChart',
  parts: ['svg', 'content', 'group', 'groupName', 'tile', 'name', 'value', 'skeleton'],
  base: {
    svg: [chartSvgStyles.svg],
    content: [chartSvgStyles.fadeIn],
    group: { stroke: 'none' },
    groupName: [
      chartSvgStyles.noPointer,
      { fill: '_textMuted', fontSize: '_xs', fontWeight: '_medium' },
    ],
    tile: {
      stroke: '_surface',
      strokeWidth: 0,
      transition: `stroke-width ${t.durations.sm} ${t.easings.standard}`,
    },
    name: [chartSvgStyles.noPointer, { fill: '_text', fontSize: '_xs', fontWeight: '_medium' }],
    value: [chartSvgStyles.noPointer, { fill: '_text', fontSize: '_xs', opacity: 0.75 }],
    // 形状是 Skeleton 的 fill
    skeleton: {},
  },
  variants: {
    active: { true: { tile: { stroke: '_text', strokeWidth: 1.5 } }, false: {} },
  },
});

/** 矩形树图的部件（createUi / Provider 的 components.TreemapChart.styles 按它定制） */
export type TreemapChartPart = (typeof treemapChartRecipe.parts)[number];

/** 写分组名时分组顶边留的空（px） */
const GROUP_TITLE = 20;
/** 块里的文字离边的距离 */
const INSET = 6;

/** 悬停的块：叶子的位置、提示框的位置 */
interface TreemapHover {
  index: number;
  x: number;
  y: number;
}

/*
 * 矩形树图的布局：扁平的明细按几个字段逐级分组成树，再按“squarified”算法切块，块的面积与数值成比例、尽量接近正方形
 * （Bruls、Huizing、van Wijk 的 squarify，写法同 d3-hierarchy 的 treemapSquarify，ISC）。
 *
 *   const root = groupTree(rows, [(row) => row.region, (row) => row.supplier], (row) => row.amount);
 *   treemapLayout(root, { width: 600, height: 300, padding: 3 });
 *   root.children[0].x0、y0、x1、y1；叶子的 data 是那一行明细
 */

/** 树上的一个节点：分组或一条明细（叶子）；布局后带上矩形 */
export interface TreemapNode<D> {
  /** 分组的值（区域名），叶子是最内层分组的值 */
  key: string;
  /** 数值：叶子是明细的值，分组是子节点之和 */
  value: number;
  /** 层级：根是 0 */
  depth: number;
  /** 叶子对应的明细 */
  data?: D;
  /** 父节点（根没有） */
  parent?: TreemapNode<D>;
  /** 子节点，按数值从大到小（叶子没有） */
  children?: TreemapNode<D>[];
  /** 左 */
  x0: number;
  /** 上 */
  y0: number;
  /** 右 */
  x1: number;
  /** 下 */
  y1: number;
}

/** treemapLayout 的选项 */
export interface TreemapLayoutOptions {
  /** 宽 */
  width: number;
  /** 高 */
  height: number;
  /** 块与块之间、分组四周留的空，默认 0 */
  padding?: number;
  /** 分组顶边多留的空（写分组名），默认同 padding */
  paddingTop?: number;
}

const blank = { x0: 0, y0: 0, x1: 0, y1: 0 };

/** 明细按 keys 逐级分组成树：同一组的明细挂在同一个分组下，数值不是正数的明细不要 */
export function groupTree<D>(
  rows: readonly D[],
  keys: readonly ((row: D) => string)[],
  value: (row: D) => number,
): TreemapNode<D> {
  const root: TreemapNode<D> = { key: '', value: 0, depth: 0, children: [], ...blank };
  for (const row of rows) {
    const amount = value(row);
    if (!(amount > 0)) continue;
    let node = root;
    keys.forEach((key, level) => {
      const name = key(row);
      const leaf = level === keys.length - 1;
      let child = leaf ? undefined : node.children!.find((item) => item.key === name);
      if (!child) {
        child = { key: name, value: 0, depth: level + 1, parent: node, ...blank };
        if (leaf) child.data = row;
        else child.children = [];
        node.children!.push(child);
      }
      child.value += leaf ? amount : 0;
      node = child;
    });
  }
  const sum = (node: TreemapNode<D>): number => {
    if (!node.children) return node.value;
    node.value = node.children.reduce((total, child) => total + sum(child), 0);
    node.children.sort((a, b) => b.value - a.value);
    return node.value;
  };
  sum(root);
  return root;
}

/** 黄金比：squarify 追求的长宽比 */
const PHI = (1 + Math.sqrt(5)) / 2;

/** 一行（或一列）子节点沿横向依次排开 */
function dice<D>(
  nodes: readonly TreemapNode<D>[],
  total: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
) {
  const k = total ? (x1 - x0) / total : 0;
  let x = x0;
  for (const node of nodes) Object.assign(node, { x0: x, y0, x1: (x += node.value * k), y1 });
}

/** 沿纵向依次排开 */
function slice<D>(
  nodes: readonly TreemapNode<D>[],
  total: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
) {
  const k = total ? (y1 - y0) / total : 0;
  let y = y0;
  for (const node of nodes) Object.assign(node, { x0, y0: y, x1, y1: (y += node.value * k) });
}

/** squarify：一行行地放，一行里不断加节点，直到再加会让最长的长宽比变差 */
function squarify<D>(parent: TreemapNode<D>, x0: number, y0: number, x1: number, y1: number) {
  const nodes = parent.children ?? [];
  let value = parent.value;
  let i0 = 0;
  while (i0 < nodes.length) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    let i1 = i0;
    let sumValue = 0;
    // 跳过数值为 0 的节点
    do sumValue = nodes[i1++]!.value;
    while (!sumValue && i1 < nodes.length);
    let minValue = sumValue;
    let maxValue = sumValue;
    const alpha = Math.max(dy / dx, dx / dy) / (value * PHI);
    let beta = sumValue * sumValue * alpha;
    let minRatio = Math.max(maxValue / beta, beta / minValue);
    for (; i1 < nodes.length; i1 += 1) {
      const nodeValue = nodes[i1]!.value;
      sumValue += nodeValue;
      minValue = Math.min(minValue, nodeValue);
      maxValue = Math.max(maxValue, nodeValue);
      beta = sumValue * sumValue * alpha;
      const ratio = Math.max(maxValue / beta, beta / minValue);
      if (ratio > minRatio) {
        sumValue -= nodeValue;
        break;
      }
      minRatio = ratio;
    }
    const row = nodes.slice(i0, i1);
    // 宽比高小：这一行横着排在顶上；否则竖着排在左边
    if (dx < dy) {
      const y = dy && value ? y0 + (dy * sumValue) / value : y1;
      dice(row, sumValue, x0, y0, x1, y);
      y0 = y;
    } else {
      const x = dx && value ? x0 + (dx * sumValue) / value : x1;
      slice(row, sumValue, x0, y0, x, y1);
      x0 = x;
    }
    value -= sumValue;
    i0 = i1;
  }
}

/** 给树上每个节点算出矩形（就地写入）：分组四周与块之间留 padding，分组顶边留 paddingTop */
export function treemapLayout<D>(
  root: TreemapNode<D>,
  { width, height, padding = 0, paddingTop = padding }: TreemapLayoutOptions,
): void {
  Object.assign(root, { x0: 0, y0: 0, x1: width, y1: height });
  const half = padding / 2;
  const position = (node: TreemapNode<D>) => {
    if (!node.children?.length) return;
    // 子节点先在外扩半个间距的区域里切块，各自再缩回半个间距：相邻两块之间正好一个 padding（同 d3 的 paddingInner）
    const top = node === root ? 0 : paddingTop;
    const inset = node === root ? 0 : padding;
    let x0 = node.x0 + inset - half;
    let y0 = node.y0 + top - half;
    let x1 = node.x1 - inset + half;
    let y1 = node.y1 - inset + half;
    if (x1 < x0) x0 = x1 = (x0 + x1) / 2;
    if (y1 < y0) y0 = y1 = (y0 + y1) / 2;
    squarify(node, x0, y0, x1, y1);
    for (const child of node.children) {
      child.x0 += half;
      child.y0 += half;
      child.x1 = Math.max(child.x0, child.x1 - half);
      child.y1 = Math.max(child.y0, child.y1 - half);
      position(child);
    }
  };
  position(root);
}

/** 矩形树图 */
export const TreemapChart = _component(
  <T extends object>({
    data,
    groups,
    value,
    valueFormat,
    unit,
    height = 300,
    groupLabels = false,
    _hiddenGroups: hiddenGroups = _bindable<string[]>([]),
    loading = false,
    empty,
    tooltip = true,
    propsSvg,
    propsGroup,
    propsGroupName,
    propsTile,
    propsName,
    propsValue,
    gap,
    ...rest
  }: TreemapChartProps<T>) => {
    const lang = useLang();
    const format = useFormat();
    const ui = useComponent(treemapChartRecipe, () => ({ gap }), { gap: 3 });
    const area = usePlotArea();
    let hovered = _state.raw<TreemapHover | null>(null);
    const numberOf = (row: T) => {
      const amount = seriesValue(row, value);
      return amount === undefined ? 0 : Math.max(toNumber(amount), 0);
    };
    const topOf = (row: T) => String(row[groups[0]!] ?? '');
    const visible = _derived(data.filter((row) => !hiddenGroups.includes(topOf(row))));
    const total = _derived(visible.reduce((sum, row) => sum + numberOf(row), 0));
    // 顶层分组的颜色：按第一次出现的顺序取色板
    const topColors = _derived(
      new Map(
        [...new Set(data.map(topOf))].map((key, position) => [
          key,
          resolveColor(undefined, position),
        ]),
      ),
    );
    const valueText = useChartValueText(() => ({ valueFormat, unit }));
    const shareText = (amount: number) =>
      total === 0
        ? lang.emptyValue
        : format.number(amount / total, { style: 'percent', maximumFractionDigits: 1 });
    /** 一个节点的路径：从顶层到它 */
    const pathOf = (node: TreemapNode<T>) => {
      const keys: string[] = [];
      for (let item: TreemapNode<T> | undefined = node; item?.parent; item = item.parent)
        keys.unshift(item.key);
      return keys.join(' / ');
    };
    /** 顶层分组 */
    const topOfNode = (node: TreemapNode<T>) => {
      let item = node;
      while (item.parent?.parent) item = item.parent;
      return item;
    };

    function toggle(key: string) {
      hiddenGroups = hiddenGroups.includes(key)
        ? hiddenGroups.filter((item) => item !== key)
        : [...hiddenGroups, key];
    }

    /** 布局：分组与叶子（叶子按出现的顺序编号，悬停按它找） */
    const layout = _derived.by(() => {
      const root = groupTree(
        visible,
        groups.map((key) => (row: T) => String(row[key] ?? '')),
        numberOf,
      );
      treemapLayout(root, {
        width: area.width,
        height: area.height,
        padding: ui().options.gap,
        paddingTop: groupLabels ? GROUP_TITLE : ui().options.gap,
      });
      const branches: TreemapNode<T>[] = [];
      const leaves: TreemapNode<T>[] = [];
      const walk = (node: TreemapNode<T>) => {
        for (const child of node.children ?? []) {
          (child.children ? branches : leaves).push(child);
          walk(child);
        }
      };
      walk(root);
      return { branches, leaves };
    });

    /** 叶子的颜色：顶层分组的颜色，同一组里越靠后（数值越小）越浅 */
    const leafColor = (node: TreemapNode<T>) => {
      const base = topColors.get(topOfNode(node).key) ?? resolveColor(undefined, 0);
      const siblings = node.parent?.children ?? [node];
      const rank = siblings.indexOf(node) / Math.max(siblings.length, 1);
      return `color-mix(in srgb, ${base} ${Math.round(62 - rank * 30)}%, ${colors.surface})`;
    };

    const onPointermove = (event: PointerEvent) => (hovered = chartPointerHit(event, ['leaf']));

    function renderPlot() {
      const { branches, leaves } = layout;
      const s = ui().parts;
      return (
        <svg
          {...chartNode<'svg'>(s.svg, s.svg.sx, propsSvg, {
            width: area.width,
            height: area.height,
            onPointermove,
            onPointerleave: () => (hovered = null),
          })}
        >
          <g {...elementProps(s.content)}>
            {branches.map((node) => {
              const base = topColors.get(topOfNode(node).key) ?? resolveColor(undefined, 0);
              const width = node.x1 - node.x0;
              return (
                <g key={`group:${pathOf(node)}`}>
                  <rect
                    {...chartNode<'rect'>(
                      s.group,
                      [
                        s.group.sx,
                        chartSvgStyles.fill(`color-mix(in srgb, ${base} 14%, transparent)`),
                      ],
                      itemPart(propsGroup, node),
                      {
                        x: svgNumber(node.x0),
                        y: svgNumber(node.y0),
                        width: svgNumber(width),
                        height: svgNumber(node.y1 - node.y0),
                        rx: 4,
                      },
                    )}
                  />
                  {groupLabels && width > 40 && (
                    <text
                      {...chartNode<'text'>(
                        s.groupName,
                        s.groupName.sx,
                        itemPart(propsGroupName, node),
                        {
                          x: svgNumber(node.x0 + INSET),
                          y: svgNumber(node.y0 + GROUP_TITLE / 2 + 1),
                          'dominant-baseline': 'central',
                        },
                      )}
                    >
                      {area.truncate(node.key, width - INSET * 2)}
                    </text>
                  )}
                </g>
              );
            })}
            {leaves.map((node, index) => {
              const width = node.x1 - node.x0;
              const height = node.y1 - node.y0;
              const name = area.truncate(node.key, width - INSET * 2);
              const showName =
                height >= 22 && width >= Math.min(area.measure(node.key), 36) + INSET * 2;
              const amount = valueText(node.value);
              const showValue =
                showName && height >= 40 && area.measure(amount) <= width - INSET * 2;
              const tile = hovered?.index === index ? ui({ active: true }).parts.tile : s.tile;
              return (
                <g key={`leaf:${pathOf(node)}:${index}`}>
                  <rect
                    {...chartNode<'rect'>(
                      tile,
                      [tile.sx, chartSvgStyles.fill(leafColor(node))],
                      itemPart(propsTile, node),
                      {
                        'data-leaf': index,
                        x: svgNumber(node.x0),
                        y: svgNumber(node.y0),
                        width: svgNumber(width),
                        height: svgNumber(height),
                        rx: 3,
                      },
                    )}
                  />
                  {showName && (
                    <text
                      {...chartNode<'text'>(s.name, s.name.sx, itemPart(propsName, node), {
                        x: svgNumber(node.x0 + INSET),
                        y: svgNumber(node.y0 + INSET + 7),
                        'dominant-baseline': 'central',
                      })}
                    >
                      {name}
                    </text>
                  )}
                  {showValue && (
                    <text
                      {...chartNode<'text'>(s.value, s.value.sx, itemPart(propsValue, node), {
                        x: svgNumber(node.x0 + INSET),
                        y: svgNumber(node.y0 + INSET + 24),
                        'dominant-baseline': 'central',
                      })}
                    >
                      {amount}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      );
    }

    const tip = (): ChartTip | null => {
      const current = hovered;
      const node = current && layout.leaves[current.index];
      if (!tooltip || !current || !node) return null;
      return {
        x: current.x,
        y: current.y,
        content: chartTooltip(pathOf(node), [
          {
            label: lang.chartValue,
            color: topColors.get(topOfNode(node).key) ?? 'transparent',
            value: valueText(node.value),
          },
          { label: lang.chartShare, color: 'transparent', value: shareText(node.value) },
        ]),
      };
    };

    return () => (
      <ChartFrame
        {...rest}
        unit={unit}
        height={height}
        legend={[...topColors].map(([key, color]) => ({ key, label: key, color }))}
        hiddenKeys={hiddenGroups}
        onLegendToggle={toggle}
        loading={loading}
        skeleton={<Skeleton shape="fill" sx={ui().parts.skeleton.sx} />}
        isEmpty={data.length === 0}
        empty={empty}
        table={{
          columns: [
            lang.chartCategory,
            unit ? `${lang.chartValue}（${unit}）` : lang.chartValue,
            lang.chartShare,
          ],
          rows: visible.map((row) => ({
            header: groups.map((key) => String(row[key] ?? '')).join(' / '),
            // 单位已在表头里，格子只写数（同环形图）
            cells: [
              format.number(seriesValue(row, value) ?? 0, valueFormat),
              shareText(numberOf(row)),
            ],
          })),
        }}
        plotRef={area.ref}
        plot={
          area.ready && visible.length > 0
            ? [renderPlot(), <ChartTooltipBox key="tooltip" tip={tip()} width={area.width} />]
            : null
        }
      />
    );
  },
);
