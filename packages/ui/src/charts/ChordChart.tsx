/**
 * 弦图：节点排成一圈，两两之间的流量画成弦，看几方之间相互往来的多少（部门协作、地区间人口流动、贸易往来）。
 *
 *   <ChordChart aria-label="部门协作" nodes={departments} links={collaborations} />
 *
 * 数据同 SankeyChart（节点 { id, label?, color? }，流向 { source, target, value }）；弦取起点节点的颜色。
 * 悬停一段弧出这个节点的总量并突出它的弦，悬停一根弦出“起点 → 终点”的流量；点图例隐藏一个节点，连同它的弦。
 * 布局见 chordLayout：弧长是流入加流出，弦的两端都按流量定宽。
 * 单位、加载与空状态、给读屏的数据表（每条流向一行）同其他图表（见 ChartFrame）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useLang } from '../config/context';
import { useFormat, type NumericFormat } from '../config/lang/format';
import { t } from '../config/theme/tokens';
import { Skeleton } from '../feedback/Skeleton';
import { svgNumber } from '../utils/data/number';
import { elementProps, type PartProps } from '../utils/props';
import {
  flowData,
  resolveFlowNodes,
  type FlowLayoutLink,
  type FlowLink,
  type FlowNode,
  type ResolvedFlowNode,
} from './flow';
import { ChartFrame, chartTooltip, useChartValueText, type ChartFrameParts } from './frame';
import {
  ChartTooltipBox,
  chartSvgStyles,
  chartPointerHit,
  chartNode,
  itemPart,
  usePlotArea,
  type ChartItemPart,
  type ChartTip,
  type ChartTooltipParts,
} from './plot';
import { arcPath, polarPoint, ribbonPath } from './shape';
import { useComponent } from '../config/components';

/** 弦图自己的部件属性：盖在组件的样式上，几何（路径、坐标）由组件算 */
export interface ChordChartParts {
  /** 绘图的 svg */
  propsSvg?: PartProps<'svg'>;
  /** 弦（两个节点之间的流向）；可以按流向给 */
  propsLink?: ChartItemPart<'path', FlowLayoutLink>;
  /** 节点的弧；可以按节点给 */
  propsNode?: ChartItemPart<'path', ResolvedFlowNode>;
  /** 弧外的名字（没有图例时）；可以按节点给 */
  propsLabel?: ChartItemPart<'text', ResolvedFlowNode>;
}

/** ChordChart 的选项：可以在 createUi / Provider 的 components.ChordChart.defaults 里统一设置 */
export interface ChordChartOptions {
  /**
   * 外圈弧的粗细（px）
   * @default 14
   */
  arcWidth?: number;
  /**
   * 弧与弦之间的空（px）
   * @default 3
   */
  arcGap?: number;
}

/** 未声明的属性落到外层 div（role="figure"）上，aria-label 是图表的名称 */
export interface ChordChartProps
  extends
    PartProps<'div', 'role' | 'aria-busy'>,
    ChartFrameParts,
    ChordChartOptions,
    ChartTooltipParts,
    ChordChartParts {
  /** 节点 */
  nodes: readonly FlowNode[];
  /** 流向 */
  links: readonly FlowLink[];
  /** 数值的格式（可缩放，如以万元为单位）：提示框、数据表共用 */
  valueFormat?: NumericFormat;
  /** 单位：显示在左上方，数值后面带上 */
  unit?: string;
  /**
   * 绘图区的高度；数字按 px
   * @default 320
   */
  height?: number | string;
  /**
   * 图例：点一下隐藏节点；关掉时节点名写在弧的外侧
   * @default true
   */
  legend?: boolean;
  /**
   * 悬停时的提示框
   * @default true
   */
  tooltip?: boolean;
  /**
   * 加载中：绘图区显示一个圆形的骨架，带 aria-busy
   * @default false
   */
  loading?: boolean;
  /** 隐藏的节点（存 id）：点图例时写回，父级可以写 _hiddenNodes={ids} */
  _hiddenNodes?: string[];
  /** 没有数据时显示的内容，默认是“暂无数据” */
  empty?: VNodeChild;
}

/**
 * 弦图的配方：部件 svg、content（进场淡入的一层）、links、link（弦）、node（节点的弧）、label（弧外的名字）、skeleton。
 * 档位 emphasis：悬停时相关的弦加深（active）、其余的弦与弧变淡（faded）。
 * 外层、图例、提示框这些共用的部分见 chartRecipe（components.Chart）
 */
export const chordChartRecipe = css.recipe({
  name: 'ChordChart',
  parts: ['svg', 'content', 'links', 'link', 'node', 'label', 'skeleton'],
  base: {
    svg: [chartSvgStyles.svg],
    content: [chartSvgStyles.fadeIn],
    links: {},
    link: {
      fillOpacity: 0.45,
      stroke: '_surface',
      strokeOpacity: 0.6,
      strokeWidth: 0.5,
      transition: `fill-opacity ${t.durations.sm} ${t.easings.standard}`,
    },
    node: { transition: `opacity ${t.durations.sm} ${t.easings.standard}` },
    label: [chartSvgStyles.noPointer, { fill: '_textMuted', fontSize: '_xs' }],
    // 形状是 Skeleton 的 disc
    skeleton: {},
  },
  variants: {
    emphasis: {
      none: {},
      active: { link: { fillOpacity: 0.85 } },
      faded: { link: { fillOpacity: 0.12 }, node: { opacity: 0.3 } },
    },
  },
});

/** 弦图的部件（createUi / Provider 的 components.ChordChart.styles 按它定制） */
export type ChordChartPart = (typeof chordChartRecipe.parts)[number];

/** 弧之间的空隙（弧度） */
const PAD_ANGLE = 0.04;

/** 悬停的是弧还是弦 */
interface ChordHover {
  kind: 'node' | 'link';
  index: number;
  x: number;
  y: number;
}

/*
 * 弦图的布局：节点排成一圈，每个节点一段弧（长短按流入加流出的总量），每条流向一根弦，
 * 起点一端在起点节点的弧上、终点一端在终点节点的弧上，宽度都按流量（d3-chord 的 chordDirected，ISC）。
 * 角度从 12 点钟方向顺时针（弧度），与 arcPath、ribbonPath 一致。
 *
 *   const { groups, chords } = chordLayout(3, [{ source: 0, target: 1, value: 5 }], 0.04);
 *   groups[0].start、end；chords[0].source（[起, 止]）、target
 */

/** 一条流向：起点、终点是节点的序号 */
export interface ChordInputLink {
  /** 起点节点的序号 */
  source: number;
  /** 终点节点的序号 */
  target: number;
  /** 流量，大于 0 */
  value: number;
}

/** 一个节点的弧 */
export interface ChordGroup {
  /** 节点的序号 */
  index: number;
  /** 起始角 */
  start: number;
  /** 结束角 */
  end: number;
  /** 流入加流出的总量 */
  value: number;
}

/** 一根弦 */
export interface ChordLink {
  /** 在输入里的位置 */
  index: number;
  /** 起点节点上的一段 [起始角, 结束角] */
  source: [number, number];
  /** 终点节点上的一段 */
  target: [number, number];
  /** 流量 */
  value: number;
}

/** 弦图的布局；count 是节点数，padAngle 是相邻两段弧之间的空隙（弧度） */
export function chordLayout(
  count: number,
  links: readonly ChordInputLink[],
  padAngle: number,
): { groups: ChordGroup[]; chords: ChordLink[] } {
  const totals = Array.from({ length: count }, () => 0);
  for (const link of links) {
    totals[link.source]! += link.value;
    totals[link.target]! += link.value;
  }
  const sum = totals.reduce((a, b) => a + b, 0);
  const k = sum > 0 ? Math.max(0, Math.PI * 2 - padAngle * count) / sum : 0;
  const chords: ChordLink[] = links.map((link, index) => ({
    index,
    source: [0, 0],
    target: [0, 0],
    value: link.value,
  }));
  const groups: ChordGroup[] = [];
  let angle = 0;
  for (let node = 0; node < count; node += 1) {
    const start = angle;
    // 先排流入（按起点从后往前），再排流出（按终点从前往后）：相邻节点之间的弦不交叉
    for (let other = count - 1; other >= 0; other -= 1)
      links.forEach((link, index) => {
        if (link.target !== node || link.source !== other) return;
        chords[index]!.target = [angle, (angle += link.value * k)];
      });
    for (let other = 0; other < count; other += 1)
      links.forEach((link, index) => {
        if (link.source !== node || link.target !== other) return;
        chords[index]!.source = [angle, (angle += link.value * k)];
      });
    groups.push({ index: node, start, end: angle, value: totals[node]! });
    angle += padAngle;
  }
  return { groups, chords };
}

/** 弦图 */
export const ChordChart = _component(
  ({
    nodes,
    links,
    valueFormat,
    unit,
    height = 320,
    legend = true,
    tooltip = true,
    loading = false,
    _hiddenNodes: hiddenNodes = _bindable<string[]>([]),
    empty,
    propsSvg,
    propsLink,
    propsNode,
    propsLabel,
    arcWidth,
    arcGap,
    ...rest
  }: ChordChartProps) => {
    const lang = useLang();
    const format = useFormat();
    const ui = useComponent(chordChartRecipe, () => ({ arcWidth, arcGap }), {
      arcWidth: 14,
      arcGap: 3,
    });
    const resolved = _derived(resolveFlowNodes(nodes));
    const visible = _derived(new Map([...resolved].filter(([id]) => !hiddenNodes.includes(id))));
    const valueText = useChartValueText(() => ({ valueFormat, unit }));
    const labelOf = (id: string) => resolved.get(id)?.label ?? id;
    const area = usePlotArea();
    let hovered = _state.raw<ChordHover | null>(null);

    function toggle(id: string) {
      hiddenNodes = hiddenNodes.includes(id)
        ? hiddenNodes.filter((item) => item !== id)
        : [...hiddenNodes, id];
    }

    const layout = _derived.by(() => {
      const data = flowData(visible, links);
      const order = new Map(data.nodes.map((node, position) => [node.id, position]));
      const { groups, chords } = chordLayout(
        data.nodes.length,
        data.links.map((link) => ({
          source: order.get(link.source)!,
          target: order.get(link.target)!,
          value: link.amount,
        })),
        PAD_ANGLE,
      );
      return { nodes: data.nodes, flows: data.links, groups, chords };
    });

    const onPointermove = (event: PointerEvent) =>
      (hovered = chartPointerHit(event, ['node', 'link']));

    /** 弦与悬停的弧相连（悬停弦时只有它自己）：true 突出、false 变淡、undefined 没有悬停 */
    const chordState = (index: number) => {
      const current = hovered;
      if (!current) return undefined;
      if (current.kind === 'link') return current.index === index;
      const flow = layout.flows[index]!;
      const id = layout.nodes[current.index]?.id;
      return flow.source === id || flow.target === id;
    };

    function renderPlot() {
      const { width, height: plotHeight } = area;
      // 三种强调各取一次部件层：弦一多就是几百条
      const s = ui({ emphasis: 'none' }).parts;
      const active = ui({ emphasis: 'active' }).parts;
      const faded = ui({ emphasis: 'faded' }).parts;
      // 没有图例时名字写在弧外：留出最长的名字
      const labelRoom = legend
        ? 4
        : Math.max(0, ...layout.nodes.map((node) => area.measure(node.label))) + 12;
      const outer = Math.max(
        0,
        Math.min(width / 2 - labelRoom, plotHeight / 2 - (legend ? 4 : 20)),
      );
      const inner = Math.max(0, outer - ui().options.arcWidth);
      const current = hovered;
      return (
        <svg
          {...chartNode<'svg'>(s.svg, s.svg.sx, propsSvg, {
            width,
            height: plotHeight,
            onPointermove,
            onPointerleave: () => (hovered = null),
          })}
        >
          <g
            transform={`translate(${svgNumber(width / 2)},${svgNumber(plotHeight / 2)})`}
            {...elementProps(s.content)}
          >
            <g {...elementProps(s.links)}>
              {layout.chords.map((chord) => {
                const state = chordState(chord.index);
                const flow = layout.flows[chord.index]!;
                const source = visible.get(flow.source)!;
                const link = (state === true ? active : state === false ? faded : s).link;
                return (
                  <path
                    key={chord.index}
                    {...chartNode<'path'>(
                      link,
                      [link.sx, chartSvgStyles.fill(source.color)],
                      itemPart(propsLink, flow),
                      {
                        'data-link': chord.index,
                        d: ribbonPath(
                          Math.max(0, inner - ui().options.arcGap),
                          chord.source,
                          chord.target,
                        ),
                      },
                    )}
                  />
                );
              })}
            </g>
            {layout.groups.map((group, index) => {
              const node = layout.nodes[index]!;
              const middle = (group.start + group.end) / 2;
              const [x, y] = polarPoint(outer + 8, middle);
              const arc = (current?.kind === 'node' && current.index !== index ? faded : s).node;
              return (
                <g key={node.id}>
                  <path
                    {...chartNode<'path'>(
                      arc,
                      [arc.sx, chartSvgStyles.fill(node.color)],
                      itemPart(propsNode, node),
                      {
                        'data-node': index,
                        d: arcPath({ inner, outer, start: group.start, end: group.end, corner: 2 }),
                      },
                    )}
                  />
                  {!legend && (
                    <text
                      {...chartNode<'text'>(s.label, s.label.sx, itemPart(propsLabel, node), {
                        x: svgNumber(x),
                        y: svgNumber(y),
                        // 名字横着写：右半圈左对齐、左半圈右对齐，上下两端居中
                        'text-anchor':
                          Math.abs(x) < outer * 0.2 ? 'middle' : x > 0 ? 'start' : 'end',
                        'dominant-baseline': 'central',
                      })}
                    >
                      {node.label}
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
      if (!tooltip || !current) return null;
      if (current.kind === 'node') {
        const node = layout.nodes[current.index];
        const group = layout.groups[current.index];
        if (!node || !group) return null;
        return {
          x: current.x,
          y: current.y,
          content: chartTooltip(node.label, [
            { label: lang.chartTotal, color: node.color, value: valueText(group.value) },
          ]),
        };
      }
      const flow = layout.flows[current.index];
      if (!flow) return null;
      const source = resolved.get(flow.source)!;
      return {
        x: current.x,
        y: current.y,
        content: chartTooltip(lang.chartFlowLabel(source.label, labelOf(flow.target)), [
          { label: lang.chartValue, color: source.color, value: valueText(flow.value) },
        ]),
      };
    };

    return () => (
      <ChartFrame
        {...rest}
        unit={unit}
        height={height}
        legend={
          legend
            ? [...resolved.values()].map((node) => ({
                key: node.id,
                label: node.label,
                color: node.color,
              }))
            : []
        }
        hiddenKeys={hiddenNodes}
        onLegendToggle={toggle}
        loading={loading}
        skeleton={<Skeleton shape="disc" sx={ui().parts.skeleton.sx} />}
        isEmpty={nodes.length === 0}
        empty={empty}
        table={{
          columns: [lang.chartFlow, unit ? `${lang.chartValue}（${unit}）` : lang.chartValue],
          rows: links
            .filter((link) => visible.has(link.source) && visible.has(link.target))
            .map((link) => ({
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
