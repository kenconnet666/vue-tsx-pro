/**
 * 桑基图：节点之间的流量画成粗细不同的带子，看量从哪来、到哪去、在哪流失（转化漏斗、预算分配、能源流向）。
 *
 *   <SankeyChart aria-label="注册转化" nodes={steps} links={flows} unit="人" />
 *
 * 节点是 { id, label?, color? }，流向是 { source, target, value }（value 可以是 Decimal、bigint，要大于 0；不能成环）。
 * 带子取起点节点的颜色；悬停带子出“起点 → 终点”的流量，悬停节点出它的总量并突出与它相连的带子。
 * 节点旁写名字与总量（左半边的写在右侧，右半边的写在左侧）。布局见 sankeyLayout。
 * 单位、加载与空状态、给读屏的数据表（每条流向一行）同其他图表（见 ChartFrame）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useLang } from '../config/context';
import { useFormat, type NumericFormat } from '../config/lang/format';
import { t } from '../config/theme/tokens';
import { Skeleton } from '../feedback/Skeleton';
import { elementProps, type PartProps } from '../utils/props';
import {
  flowData,
  resolveFlowNodes,
  type FlowLayoutLink,
  type FlowLink,
  type FlowNode,
  type ResolvedFlowNode,
} from './flow';
import { svgNumber } from '../utils/data/number';
import { ChartFrame, chartTooltip, useChartValueText, type ChartFrameParts } from './frame';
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
import { horizontalLinkPath } from './shape';
import { useComponent } from '../config/components';

/** 节点怎样排：justify 两端对齐（默认），left、right 靠向一侧，center 居中 */
export interface SankeyAligns {
  /** 两端对齐（默认）：按离起点的远近分列，没有流出的节点都排到最右一列 */
  justify: unknown;
  /** 靠左：每个节点排在离起点最近的一列 */
  left: unknown;
  /** 靠右：每个节点排在离终点最近的一列 */
  right: unknown;
  /** 居中：同靠左，但没有流入的节点往右挪，贴着它流向的节点 */
  center: unknown;
}

/** 桑基图自己的部件属性：盖在组件的样式上，几何（位置、路径、粗细）由组件算 */
export interface SankeyChartParts {
  /** 绘图的 svg */
  propsSvg?: PartProps<'svg'>;
  /** 流向的带子；可以按流向给 */
  propsLink?: ChartItemPart<'path', FlowLayoutLink>;
  /** 节点的矩形；可以按节点给 */
  propsNode?: ChartItemPart<'rect', ResolvedFlowNode>;
  /** 节点的名字；可以按节点给 */
  propsName?: ChartItemPart<'text', ResolvedFlowNode>;
  /** 名字下面的数值；可以按节点给 */
  propsValue?: ChartItemPart<'text', ResolvedFlowNode>;
}

/** SankeyChart 的选项：可以在 createUi / Provider 的 components.SankeyChart.defaults 里统一设置 */
export interface SankeyChartOptions {
  /**
   * 节点柱的宽（px）
   * @default 12
   */
  nodeWidth?: number;
  /**
   * 同一列里节点之间的间距（px）
   * @default 16
   */
  nodePadding?: number;
}

/** 未声明的属性落到外层 div（role="figure"）上，aria-label 是图表的名称 */
export interface SankeyChartProps
  extends
    PartProps<'div', 'role' | 'aria-busy'>,
    ChartFrameParts,
    SankeyChartOptions,
    ChartTooltipParts,
    SankeyChartParts {
  /** 节点 */
  nodes: readonly FlowNode[];
  /** 流向 */
  links: readonly FlowLink[];
  /** 数值的格式（可缩放，如以万元为单位）：节点旁的总量、提示框、数据表共用 */
  valueFormat?: NumericFormat;
  /** 单位：显示在左上方，数值后面带上 */
  unit?: string;
  /**
   * 绘图区的高度；数字按 px
   * @default 320
   */
  height?: number | string;
  /**
   * 节点的排法
   * @default 'justify'
   */
  align?: keyof SankeyAligns;
  /**
   * 悬停时的提示框
   * @default true
   */
  tooltip?: boolean;
  /**
   * 加载中：绘图区显示骨架，带 aria-busy
   * @default false
   */
  loading?: boolean;
  /** 没有数据时显示的内容，默认是“暂无数据” */
  empty?: VNodeChild;
}

/**
 * 桑基图的配方：部件 svg、content（进场淡入的一层）、links、link（带子）、node（节点）、name（节点名）、value（节点的量）、skeleton。
 * 档位 emphasis：悬停时相关的带子加深（active）、其余的变淡（faded）。
 * 外层、提示框这些共用的部分见 chartRecipe（components.Chart）
 */
export const sankeyChartRecipe = css.recipe({
  name: 'SankeyChart',
  parts: ['svg', 'content', 'links', 'link', 'node', 'name', 'value', 'skeleton'],
  base: {
    svg: [chartSvgStyles.svg],
    content: [chartSvgStyles.fadeIn],
    links: {},
    link: {
      fill: 'none',
      strokeOpacity: 0.35,
      transition: `stroke-opacity ${t.durations.sm} ${t.easings.standard}`,
    },
    node: { stroke: '_surface', strokeWidth: 1 },
    name: [
      chartSvgStyles.halo,
      chartSvgStyles.noPointer,
      { fill: '_text', fontSize: '_xs', fontWeight: '_medium' },
    ],
    value: [chartSvgStyles.halo, chartSvgStyles.noPointer, { fill: '_textMuted', fontSize: '_xs' }],
    // 形状是 Skeleton 的 fill
    skeleton: {},
  },
  variants: {
    emphasis: {
      none: {},
      active: { link: { strokeOpacity: 0.6 } },
      faded: { link: { strokeOpacity: 0.12 } },
    },
  },
});

/** 桑基图的部件（createUi / Provider 的 components.SankeyChart.styles 按它定制） */
export type SankeyChartPart = (typeof sankeyChartRecipe.parts)[number];

/** 上下留的空（px） */
const MARGIN = 8;

/** 悬停的是节点还是带子 */
interface SankeyHover {
  kind: 'node' | 'link';
  index: number;
  x: number;
  y: number;
}

/*
 * 桑基图的布局：节点按离起点的远近分列，列里的节点按流量定高，再几轮松弛让带子尽量平直、互不重叠
 * （d3-sankey 的算法，Mike Bostock，ISC；只留本库用到的部分）。
 *
 *   const { nodes, links } = sankeyLayout(['a', 'b', 'c'], [{ source: 'a', target: 'b', value: 3 }, …],
 *     { width: 600, height: 320, nodeWidth: 12, nodePadding: 16, align: 'justify' });
 *   nodes[0].x0、y0、x1、y1；links[0].y0（起点处带子中线）、y1（终点处）、width（粗细）
 *
 * 流向不能成环：有环时环上的节点停在发现环的那一列。
 */

/** 节点的排法：两端对齐、靠左、靠右、居中（同 d3-sankey 的 sankeyJustify 等） */
export type SankeyAlign = 'justify' | 'left' | 'right' | 'center';

/** 布局的输入：一条流向 */
export interface SankeyInputLink {
  /** 起点节点的 id */
  source: string;
  /** 终点节点的 id */
  target: string;
  /** 流量，大于 0 */
  value: number;
}

/** 布局后的节点 */
export interface SankeyLayoutNode {
  /** 节点的 id */
  id: string;
  /** 流量：流入、流出里较大的那个 */
  value: number;
  /** 所在的列，从 0 起 */
  layer: number;
  /** 左 */
  x0: number;
  /** 右 */
  x1: number;
  /** 上 */
  y0: number;
  /** 下 */
  y1: number;
  /** 从这个节点流出的 */
  sourceLinks: SankeyLayoutLink[];
  /** 流入这个节点的 */
  targetLinks: SankeyLayoutLink[];
}

/** 布局后的流向 */
export interface SankeyLayoutLink {
  /** 在输入里的位置 */
  index: number;
  /** 起点 */
  source: SankeyLayoutNode;
  /** 终点 */
  target: SankeyLayoutNode;
  /** 流量 */
  value: number;
  /** 带子的粗细 */
  width: number;
  /** 起点处带子中线的纵坐标 */
  y0: number;
  /** 终点处带子中线的纵坐标 */
  y1: number;
}

/** sankeyLayout 的选项 */
export interface SankeyLayoutOptions {
  /** 布局区域的宽 */
  width: number;
  /** 布局区域的高 */
  height: number;
  /** 节点的宽度 */
  nodeWidth: number;
  /** 同一列里节点的间距 */
  nodePadding: number;
  /** 节点的排法，默认 justify */
  align?: SankeyAlign;
  /** 松弛的轮数，默认 6 */
  iterations?: number;
}

type Node = SankeyLayoutNode & { depth: number; height: number };

/** 节点该排在第几列（共 columns 列） */
function columnOf(node: Node, columns: number, align: SankeyAlign): number {
  if (align === 'left') return node.depth;
  if (align === 'right') return columns - 1 - node.height;
  if (align === 'center') {
    if (node.targetLinks.length) return node.depth;
    return node.sourceLinks.length
      ? Math.min(...node.sourceLinks.map((link) => (link.target as Node).depth)) - 1
      : 0;
  }
  return node.sourceLinks.length ? node.depth : columns - 1;
}

/** 从起点（或终点）一层层往外数：depth 是离起点的步数，height 是离终点的步数 */
function assignDepths(nodes: readonly Node[], forward: boolean) {
  let current = new Set(nodes);
  for (let step = 0; current.size && step <= nodes.length; step += 1) {
    const next = new Set<Node>();
    for (const node of current) {
      if (forward) node.depth = step;
      else node.height = step;
      for (const link of forward ? node.sourceLinks : node.targetLinks)
        next.add((forward ? link.target : link.source) as Node);
    }
    current = next;
  }
}

const byBreadth = (a: SankeyLayoutNode, b: SankeyLayoutNode) => a.y0 - b.y0;
const bySourceBreadth = (a: SankeyLayoutLink, b: SankeyLayoutLink) =>
  byBreadth(a.source, b.source) || a.index - b.index;
const byTargetBreadth = (a: SankeyLayoutLink, b: SankeyLayoutLink) =>
  byBreadth(a.target, b.target) || a.index - b.index;

/** 桑基图的布局（见文件开头） */
export function sankeyLayout(
  ids: readonly string[],
  input: readonly SankeyInputLink[],
  { width, height, nodeWidth, nodePadding, align = 'justify', iterations = 6 }: SankeyLayoutOptions,
): { nodes: SankeyLayoutNode[]; links: SankeyLayoutLink[] } {
  const nodes: Node[] = ids.map((id) => ({
    id,
    value: 0,
    layer: 0,
    depth: 0,
    height: 0,
    x0: 0,
    x1: 0,
    y0: 0,
    y1: 0,
    sourceLinks: [],
    targetLinks: [],
  }));
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const links: SankeyLayoutLink[] = input.flatMap((link, index) => {
    const source = byId.get(link.source);
    const target = byId.get(link.target);
    if (!source || !target || !(link.value > 0)) return [];
    const laid = { index, source, target, value: link.value, width: 0, y0: 0, y1: 0 };
    source.sourceLinks.push(laid);
    target.targetLinks.push(laid);
    return [laid];
  });
  const total = (list: readonly SankeyLayoutLink[]) =>
    list.reduce((sum, link) => sum + link.value, 0);
  for (const node of nodes) node.value = Math.max(total(node.sourceLinks), total(node.targetLinks));
  assignDepths(nodes, true);
  assignDepths(nodes, false);

  // 分列：横坐标按列均分
  const columnCount = Math.max(0, ...nodes.map((node) => node.depth)) + 1;
  const kx = columnCount > 1 ? (width - nodeWidth) / (columnCount - 1) : 0;
  const columns: Node[][] = Array.from({ length: columnCount }, () => []);
  for (const node of nodes) {
    const layer = Math.max(
      0,
      Math.min(columnCount - 1, Math.floor(columnOf(node, columnCount, align))),
    );
    node.layer = layer;
    node.x0 = layer * kx;
    node.x1 = node.x0 + nodeWidth;
    columns[layer]!.push(node);
  }

  const longest = Math.max(1, ...columns.map((column) => column.length));
  const py = longest > 1 ? Math.min(nodePadding, height / (longest - 1)) : nodePadding;

  const reorderLinks = (node: SankeyLayoutNode) => {
    node.sourceLinks.sort(byTargetBreadth);
    node.targetLinks.sort(bySourceBreadth);
  };
  // 节点挪动之后，与它相连的节点上的带子顺序跟着变
  const reorderNodeLinks = (node: SankeyLayoutNode) => {
    for (const link of node.targetLinks) link.source.sourceLinks.sort(byTargetBreadth);
    for (const link of node.sourceLinks) link.target.targetLinks.sort(bySourceBreadth);
  };

  // 初始：按流量定高（各列取能放下的最小比例），列里从上往下排，余下的空均分到间隔里
  const ky = Math.min(
    ...columns
      .filter((column) => column.length)
      .map(
        (column) =>
          (height - (column.length - 1) * py) /
          (column.reduce((sum, node) => sum + node.value, 0) || 1),
      ),
  );
  for (const column of columns) {
    let y = 0;
    for (const node of column) {
      node.y0 = y;
      node.y1 = y + node.value * ky;
      y = node.y1 + py;
      for (const link of node.sourceLinks) link.width = link.value * ky;
    }
    const spread = (height - y + py) / (column.length + 1);
    column.forEach((node, i) => {
      node.y0 += spread * (i + 1);
      node.y1 += spread * (i + 1);
    });
    column.forEach(reorderLinks);
  }

  /** 让 source → target 的带子平直时 target 的 y0（同 d3-sankey 的 targetTop） */
  const targetTop = (source: SankeyLayoutNode, target: SankeyLayoutNode) => {
    let y = source.y0 - ((source.sourceLinks.length - 1) * py) / 2;
    for (const link of source.sourceLinks) {
      if (link.target === target) break;
      y += link.width + py;
    }
    for (const link of target.targetLinks) {
      if (link.source === source) break;
      y -= link.width;
    }
    return y;
  };
  /** 让 source → target 的带子平直时 source 的 y0 */
  const sourceTop = (source: SankeyLayoutNode, target: SankeyLayoutNode) => {
    let y = target.y0 - ((target.targetLinks.length - 1) * py) / 2;
    for (const link of target.targetLinks) {
      if (link.source === source) break;
      y += link.width + py;
    }
    for (const link of source.sourceLinks) {
      if (link.target === target) break;
      y -= link.width;
    }
    return y;
  };

  const shift = (node: SankeyLayoutNode, dy: number) => {
    node.y0 += dy;
    node.y1 += dy;
  };
  /** 列里的节点互不重叠、不出上下边：从中间的节点往两头推，再从两头往回推 */
  const resolveCollisions = (column: SankeyLayoutNode[], alpha: number) => {
    const pushDown = (from: number, start: number) => {
      let y = start;
      for (let i = from; i < column.length; i += 1) {
        const dy = (y - column[i]!.y0) * alpha;
        if (dy > 1e-6) shift(column[i]!, dy);
        y = column[i]!.y1 + py;
      }
    };
    const pushUp = (from: number, start: number) => {
      let y = start;
      for (let i = from; i >= 0; i -= 1) {
        const dy = (column[i]!.y1 - y) * alpha;
        if (dy > 1e-6) shift(column[i]!, -dy);
        y = column[i]!.y0 - py;
      }
    };
    const middle = column.length >> 1;
    const subject = column[middle];
    if (!subject) return;
    pushUp(middle - 1, subject.y0 - py);
    pushDown(middle + 1, subject.y1 + py);
    pushUp(column.length - 1, height);
    pushDown(0, 0);
  };

  /** 一列节点朝着与它相连的另一侧节点挪（按流量加权），再消除重叠 */
  const relax = (column: Node[], alpha: number, beta: number, fromLeft: boolean) => {
    for (const node of column) {
      let y = 0;
      let weight = 0;
      for (const link of fromLeft ? node.targetLinks : node.sourceLinks) {
        const v = link.value * (link.target.layer - link.source.layer);
        y += (fromLeft ? targetTop(link.source, node) : sourceTop(node, link.target)) * v;
        weight += v;
      }
      if (!(weight > 0)) continue;
      shift(node, (y / weight - node.y0) * alpha);
      reorderNodeLinks(node);
    }
    column.sort(byBreadth);
    resolveCollisions(column, beta);
  };
  for (let i = 0; i < iterations; i += 1) {
    const alpha = 0.99 ** i;
    const beta = Math.max(1 - alpha, (i + 1) / iterations);
    for (let c = columns.length - 2; c >= 0; c -= 1) relax(columns[c]!, alpha, beta, false);
    for (let c = 1; c < columns.length; c += 1) relax(columns[c]!, alpha, beta, true);
  }

  // 带子在两端节点上的位置：按另一端的上下顺序依次排开
  for (const node of nodes) {
    let y0 = node.y0;
    let y1 = node.y0;
    for (const link of node.sourceLinks) {
      link.y0 = y0 + link.width / 2;
      y0 += link.width;
    }
    for (const link of node.targetLinks) {
      link.y1 = y1 + link.width / 2;
      y1 += link.width;
    }
  }
  return { nodes, links };
}

/** 桑基图 */
export const SankeyChart = _component(
  ({
    nodes,
    links,
    valueFormat,
    unit,
    height = 320,
    align = 'justify',
    tooltip = true,
    loading = false,
    empty,
    propsSvg,
    propsLink,
    propsNode,
    propsName,
    propsValue,
    nodeWidth,
    nodePadding,
    ...rest
  }: SankeyChartProps) => {
    const lang = useLang();
    const format = useFormat();
    const ui = useComponent(sankeyChartRecipe, () => ({ nodeWidth, nodePadding }), {
      nodeWidth: 12,
      nodePadding: 16,
    });
    const resolved = _derived(resolveFlowNodes(nodes));
    const valueText = useChartValueText(() => ({ valueFormat, unit }));
    const labelOf = (id: string) => resolved.get(id)?.label ?? id;
    const area = usePlotArea();
    let hovered = _state.raw<SankeyHover | null>(null);

    const layout = _derived.by(() => {
      const data = flowData(resolved, links);
      const laid = sankeyLayout(
        data.nodes.map((node) => node.id),
        data.links.map((link) => ({
          source: link.source,
          target: link.target,
          value: link.amount,
        })),
        {
          width: area.width,
          height: Math.max(0, area.height - MARGIN * 2),
          nodeWidth: ui().options.nodeWidth,
          nodePadding: ui().options.nodePadding,
          align,
        },
      );
      return { ...laid, flows: data.links };
    });

    const onPointermove = (event: PointerEvent) =>
      (hovered = chartPointerHit(event, ['node', 'link']));

    /** 带子与悬停的节点相连（悬停带子时只有它自己）：true 突出、false 变淡、undefined 没有悬停 */
    const linkState = (index: number) => {
      const current = hovered;
      if (!current) return undefined;
      if (current.kind === 'link') return current.index === index;
      const link = layout.links[index]!;
      const node = layout.nodes[current.index]!;
      return link.source === node || link.target === node;
    };

    function renderPlot() {
      const { width } = area;
      // 三种强调各取一次部件层，不按条重算
      const s = ui({ emphasis: 'none' }).parts;
      const active = ui({ emphasis: 'active' }).parts;
      const faded = ui({ emphasis: 'faded' }).parts;
      return (
        <svg
          {...chartNode<'svg'>(s.svg, s.svg.sx, propsSvg, {
            width,
            height: area.height,
            onPointermove,
            onPointerleave: () => (hovered = null),
          })}
        >
          <g transform={`translate(0,${MARGIN})`} {...elementProps(s.content)}>
            <g {...elementProps(s.links)}>
              {layout.links.map((link, index) => {
                const state = linkState(index);
                const band = (state === true ? active : state === false ? faded : s).link;
                return (
                  <path
                    key={index}
                    {...chartNode<'path'>(
                      band,
                      [band.sx, chartSvgStyles.stroke(resolved.get(link.source.id)!.color)],
                      itemPart(propsLink, layout.flows[index]!),
                      {
                        'data-link': index,
                        d: horizontalLinkPath(link.source.x1, link.y0, link.target.x0, link.y1),
                        'stroke-width': svgNumber(Math.max(1, link.width)),
                      },
                    )}
                  />
                );
              })}
            </g>
            {layout.nodes.map((node, index) => {
              const info = resolved.get(node.id)!;
              // 左半边的节点名字写在右侧，右半边的写在左侧：都朝着图的中间
              const right = node.x0 < width / 2;
              const middle = (node.y0 + node.y1) / 2;
              const x = right ? node.x1 + 6 : node.x0 - 6;
              const anchor = right ? 'start' : 'end';
              return (
                <g key={node.id}>
                  <rect
                    {...chartNode<'rect'>(
                      s.node,
                      [s.node.sx, chartSvgStyles.fill(info.color)],
                      itemPart(propsNode, info),
                      {
                        'data-node': index,
                        x: svgNumber(node.x0),
                        y: svgNumber(node.y0),
                        width: ui().options.nodeWidth,
                        height: svgNumber(Math.max(1, node.y1 - node.y0)),
                        rx: 2,
                      },
                    )}
                  />
                  <text
                    {...chartNode<'text'>(s.name, s.name.sx, itemPart(propsName, info), {
                      x,
                      y: svgNumber(middle - 7),
                      'text-anchor': anchor,
                      'dominant-baseline': 'central',
                    })}
                  >
                    {info.label}
                  </text>
                  <text
                    {...chartNode<'text'>(s.value, s.value.sx, itemPart(propsValue, info), {
                      x,
                      y: svgNumber(middle + 8),
                      'text-anchor': anchor,
                      'dominant-baseline': 'central',
                    })}
                  >
                    {valueText(node.value)}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      );
    }

    const tip = (): ChartTip | null => {
      const current = hovered;
      if (!tooltip || !current) return null;
      if (current.kind === 'node') {
        const node = layout.nodes[current.index];
        const info = node && resolved.get(node.id);
        if (!node || !info) return null;
        return {
          x: current.x,
          y: current.y,
          content: chartTooltip(info.label, [
            { label: lang.chartTotal, color: info.color, value: valueText(node.value) },
          ]),
        };
      }
      const link = layout.links[current.index];
      if (!link) return null;
      const source = resolved.get(link.source.id)!;
      return {
        x: current.x,
        y: current.y,
        content: chartTooltip(lang.chartFlowLabel(source.label, labelOf(link.target.id)), [
          {
            label: lang.chartValue,
            color: source.color,
            value: valueText(layout.flows[link.index]!.value),
          },
        ]),
      };
    };

    return () => (
      <ChartFrame
        {...rest}
        unit={unit}
        height={height}
        legend={[]}
        hiddenKeys={[]}
        onLegendToggle={() => {}}
        loading={loading}
        skeleton={<Skeleton shape="fill" sx={ui().parts.skeleton.sx} />}
        isEmpty={nodes.length === 0}
        empty={empty}
        table={{
          columns: [lang.chartFlow, unit ? `${lang.chartValue}（${unit}）` : lang.chartValue],
          rows: links.map((link) => ({
            header: lang.chartFlowLabel(labelOf(link.source), labelOf(link.target)),
            cells: [format.number(link.value, valueFormat)],
          })),
        }}
        plotRef={area.ref}
        plot={
          area.ready
            ? [renderPlot(), <ChartTooltipBox key="tooltip" tip={tip()} width={area.width} />]
            : null
        }
      />
    );
  },
);
