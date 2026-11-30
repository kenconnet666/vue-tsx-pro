/**
 * 旭日图：层级数据画成一圈一圈的环，里圈是上级、外圈是下级，角度按数值分，看整体里各层级占多少（预算的部门 → 科目、
 * 销售额的大区 → 门店 → 品类）。
 *
 *   <SunburstChart aria-label="预算构成" data={[{ name: '研发', children: [{ name: '人力', value: 420 }, …] }, …]} />
 *
 * 节点的 value 是自己的数值；有 children 时不写 value，按下级相加（写了也以下级之和为准，画出来的角度才对得上）。
 * 第一层按顺序取图表色板（color 可以按节点给），下级用上级的颜色逐层变浅。中间写合计，悬停一块时换成它的名字与数值。
 * 图例是第一层，点一项隐藏它（合计与占比按剩下的重算）。读屏的数据表按层级列出各块的路径、数值与占比。
 * 部件见 sunburstChartRecipe（createUi / Provider 的 components.SunburstChart 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useComponent } from '../config/components';
import { useLang } from '../config/context';
import { useFormat, type NumericFormat } from '../config/lang/format';
import { t } from '../config/theme/tokens';
import { Skeleton } from '../feedback/Skeleton';
import { svgNumber } from '../utils/data/number';
import { toNumber, type NumericValue } from '../utils/data/numeric';
import { elementProps, type PartProps } from '../utils/props';
import { tint } from './color-scale';
import { ChartFrame, chartTooltip, useChartValueText, type ChartFrameParts } from './frame';
import {
  ChartTooltipBox,
  chartHit,
  chartNode,
  chartPointerHit,
  chartSvgStyles,
  itemPart,
  usePlotArea,
  type ChartItemPart,
  type ChartTip,
  type ChartTooltipParts,
} from './plot';
import { resolveColor, type ChartColor } from './series';
import { arcPath } from './shape';

/** 一个节点：名字、数值（有下级时按下级相加）、颜色、下级 */
export interface SunburstNode {
  /** 名字：同一个上级下面不要重名 */
  name: string;
  /** 数值；有 children 时按下级相加 */
  value?: NumericValue;
  /** 颜色；不写时第一层按顺序取色板，下级跟着上级 */
  color?: ChartColor;
  /** 下级 */
  children?: readonly SunburstNode[];
}

/** 画出来的一块：节点、从第一层到它的路径、层级（第一层是 1）、数值、角度与颜色 */
export interface SunburstArc {
  /** 这一块的节点 */
  node: SunburstNode;
  /** 从第一层到它的名字 */
  path: readonly string[];
  /** 层级：第一层是 1 */
  depth: number;
  /** 数值：叶子是自己的值，有子节点时是子节点之和 */
  value: number;
  /** 起始角（弧度，从正上方顺时针） */
  start: number;
  /** 结束角（弧度） */
  end: number;
  /** 颜色：第一层按色板取，里层跟着它的第一层 */
  color: string;
}

/** 旭日图自己的部件属性：盖在组件的样式上，几何（路径、坐标）由组件算 */
export interface SunburstChartParts {
  /** 绘图的 svg */
  propsSvg?: PartProps<'svg'>;
  /** 每一块；可以按块给 */
  propsArc?: ChartItemPart<'path', SunburstArc>;
  /** 中间的大字 */
  propsCenterValue?: PartProps<'text'>;
  /** 中间大字下面的小字 */
  propsCenterTitle?: PartProps<'text'>;
}

/** SunburstChart 的选项：可以在 createUi / Provider 的 components.SunburstChart.defaults 里统一设置 */
export interface SunburstChartOptions {
  /**
   * 中间留空的半径，占外圈半径的比例（0 是实心的，没有中间的字）
   * @default 0.3
   */
  innerRadius?: number;
  /**
   * 每往外一层颜色变浅多少（百分点）
   * @default 18
   */
  fade?: number;
}

/** 未声明的属性落到外层 div（role="figure"）上，aria-label 是图表的名称 */
export interface SunburstChartProps
  extends
    PartProps<'div', 'role' | 'aria-busy'>,
    ChartFrameParts,
    SunburstChartOptions,
    ChartTooltipParts,
    SunburstChartParts {
  /** 第一层的节点 */
  data: readonly SunburstNode[];
  /** 数值的格式：中间的合计、提示框、数据表共用 */
  valueFormat?: NumericFormat;
  /** 单位：显示在左上方，数值后面带上 */
  unit?: string;
  /**
   * 绘图区的高度；数字按 px
   * @default 320
   */
  height?: number | string;
  /**
   * 图例（第一层的节点）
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
  /** 隐藏的第一层节点（存名字）：点图例时写回，父级可以写 _hiddenItems={names} */
  _hiddenItems?: string[];
  /** 没有数据时显示的内容，默认是“暂无数据” */
  empty?: VNodeChild;
  /**
   * 点了一块（下钻）：参数是这一块；写了它时指针是手形。
   * 点图是鼠标的捷径：同样的去处在页面上还要有链接或按钮
   */
  onItemClick?: (arc: SunburstArc) => void;
}

/**
 * 旭日图的配方：部件 svg、content（整张图，进场时从略小淡入放大）、arc（每一块）、centerLabel、centerValue、
 * centerTitle、skeleton（加载中的圆形骨架）。外层、图例、提示框这些共用的部分见 chartRecipe（components.Chart）
 */
export const sunburstChartRecipe = css.recipe({
  name: 'SunburstChart',
  parts: ['svg', 'content', 'arc', 'centerLabel', 'centerValue', 'centerTitle', 'skeleton'],
  base: {
    svg: [chartSvgStyles.svg],
    content: {
      transformBox: 'fill-box',
      transformOrigin: 'center',
      opacity: { default: 1, '@starting-style': 0 },
      scale: { default: '1', '@starting-style': '0.9' },
      transition: `opacity ${t.durations.lg} ${t.easings.standard}, scale ${t.durations.lg} ${t.easings.standard}`,
    },
    arc: [chartSvgStyles.dimmable, { stroke: '_surface', strokeWidth: 1 }],
    centerLabel: [chartSvgStyles.noPointer],
    centerValue: { fill: '_text', fontSize: '_lg', fontWeight: '_semibold' },
    centerTitle: { fill: '_textMuted', fontSize: '_xs' },
    // 形状是 Skeleton 的 disc
    skeleton: {},
  },
});

/** 旭日图的部件（createUi / Provider 的 components.SunburstChart.styles 按它定制） */
export type SunburstChartPart = (typeof sunburstChartRecipe.parts)[number];

/** 节点的数值：有下级时是下级之和，负数按 0 */
function totalOf(node: SunburstNode): number {
  if (node.children?.length) return node.children.reduce((sum, child) => sum + totalOf(child), 0);
  return node.value === undefined ? 0 : Math.max(toNumber(node.value), 0);
}

/** 层数：只有第一层时是 1 */
function depthOf(nodes: readonly SunburstNode[]): number {
  return nodes.length ? 1 + Math.max(...nodes.map((node) => depthOf(node.children ?? []))) : 0;
}

/** 旭日图 */
export const SunburstChart = _component(
  ({
    data,
    innerRadius,
    fade,
    valueFormat,
    unit,
    height = 320,
    legend = true,
    tooltip = true,
    loading = false,
    _hiddenItems: hiddenItems = _bindable<string[]>([]),
    empty,
    onItemClick,
    propsSvg,
    propsArc,
    propsCenterValue,
    propsCenterTitle,
    ...rest
  }: SunburstChartProps) => {
    const lang = useLang();
    const format = useFormat();
    const ui = useComponent(sunburstChartRecipe, () => ({ innerRadius, fade }), {
      innerRadius: 0.3,
      fade: 18,
    });
    const area = usePlotArea();
    let hovered = _state.raw<{ index: number; x: number; y: number } | null>(null);
    const valueText = useChartValueText(() => ({ valueFormat, unit }));

    // 第一层的颜色按原来的顺序定：隐藏一项时其余的不换色
    const topColors = _derived(
      new Map(data.map((node, index) => [node.name, resolveColor(node.color, index)])),
    );
    const visible = _derived(data.filter((node) => !hiddenItems.includes(node.name)));
    const total = _derived(visible.reduce((sum, node) => sum + totalOf(node), 0));
    const depth = _derived(depthOf(visible));

    /** 各块：先序（上级在前），角度从 12 点钟方向顺时针 */
    const arcs = _derived.by((): SunburstArc[] => {
      const result: SunburstArc[] = [];
      const step = ui().options.fade;
      const walk = (
        nodes: readonly SunburstNode[],
        path: readonly string[],
        start: number,
        span: number,
        parentColor: string | undefined,
      ) => {
        const sum = nodes.reduce((acc, node) => acc + totalOf(node), 0);
        let angle = start;
        for (const node of nodes) {
          const amount = totalOf(node);
          const sweep = sum > 0 ? (amount / sum) * span : 0;
          const level = path.length + 1;
          const own = node.color ? resolveColor(node.color, 0) : undefined;
          const color =
            own ??
            (parentColor
              ? tint(parentColor, Math.max(40, 100 - step))
              : (topColors.get(node.name) ?? resolveColor(undefined, result.length)));
          const nodePath = [...path, node.name];
          result.push({
            node,
            path: nodePath,
            depth: level,
            value: amount,
            start: angle,
            end: angle + sweep,
            color,
          });
          if (node.children?.length) walk(node.children, nodePath, angle, sweep, own ?? color);
          angle += sweep;
        }
      };
      walk(visible, [], 0, total > 0 ? Math.PI * 2 : 0, undefined);
      return result;
    });

    const shareText = (amount: number) =>
      total === 0
        ? lang.emptyValue
        : format.number(amount / total, { style: 'percent', maximumFractionDigits: 1 });

    function toggle(name: string) {
      hiddenItems = hiddenItems.includes(name)
        ? hiddenItems.filter((item) => item !== name)
        : [...hiddenItems, name];
    }

    const onPointermove = (event: PointerEvent) => (hovered = chartPointerHit(event, ['index']));
    function onClick(event: MouseEvent) {
      const hit = chartHit(event, ['index']);
      const arc = hit && arcs[hit.index];
      if (arc) onItemClick?.(arc);
    }

    function renderPlot() {
      const { width, height } = area;
      const s = ui().parts;
      // 留出悬停时一块往外长的 4px
      const outer = Math.max(0, Math.min(width, height) / 2 - 6);
      const hole = Math.min(Math.max(ui().options.innerRadius, 0), 0.8) * outer;
      const ring = depth > 0 ? (outer - hole) / depth : 0;
      const current = hovered && arcs[hovered.index];
      const showCenter = hole >= 28;
      return (
        <svg
          {...chartNode<'svg'>(s.svg, s.svg.sx, propsSvg, {
            width,
            height,
            onPointermove,
            onPointerleave: () => (hovered = null),
            onClick,
          })}
        >
          <g transform={`translate(${svgNumber(width / 2)},${svgNumber(height / 2)})`}>
            <g {...elementProps(s.content)}>
              {arcs.map((arc, index) => {
                const inner = hole + (arc.depth - 1) * ring;
                const active = hovered?.index === index;
                // 悬停时这一块与它的上级、下级照常，别的变淡：看得出它在哪一支
                const related =
                  current &&
                  (arc.path.join('\0').startsWith(current.path.join('\0')) ||
                    current.path.join('\0').startsWith(arc.path.join('\0')));
                return (
                  <path
                    key={arc.path.join('\0')}
                    {...chartNode<'path'>(
                      s.arc,
                      [
                        s.arc.sx,
                        chartSvgStyles.fill(arc.color),
                        current && !related && chartSvgStyles.dimmed,
                      ],
                      itemPart(propsArc, arc),
                      {
                        'data-index': index,
                        d: arcPath({
                          inner,
                          outer: inner + ring + (active ? 4 : 0),
                          start: arc.start,
                          end: arc.end,
                        }),
                      },
                    )}
                  />
                );
              })}
            </g>
            {showCenter && (
              <g {...elementProps(s.centerLabel)}>
                <text
                  {...chartNode<'text'>(s.centerValue, s.centerValue.sx, propsCenterValue, {
                    y: -2,
                    'text-anchor': 'middle',
                  })}
                >
                  {format.number(current ? current.value : total, valueFormat)}
                </text>
                <text
                  {...chartNode<'text'>(s.centerTitle, s.centerTitle.sx, propsCenterTitle, {
                    y: 16,
                    'text-anchor': 'middle',
                  })}
                >
                  {current ? area.truncate(current.node.name, hole * 1.6) : lang.chartTotal}
                </text>
              </g>
            )}
          </g>
        </svg>
      );
    }

    const tip = (): ChartTip | null => {
      const current = hovered;
      const arc = current && arcs[current.index];
      if (!tooltip || !current || !arc) return null;
      return {
        x: current.x,
        y: current.y,
        content: chartTooltip(arc.path.join(' / '), [
          { label: lang.chartValue, color: arc.color, value: valueText(arc.value) },
          { label: lang.chartShare, color: 'transparent', value: shareText(arc.value) },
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
            ? data.map((node) => ({
                key: node.name,
                label: node.name,
                color: topColors.get(node.name)!,
              }))
            : []
        }
        hiddenKeys={hiddenItems}
        onLegendToggle={toggle}
        loading={loading}
        skeleton={<Skeleton shape="disc" sx={ui().parts.skeleton.sx} />}
        clickable={onItemClick != null}
        isEmpty={data.length === 0}
        empty={empty}
        table={{
          columns: [
            lang.chartCategory,
            unit ? `${lang.chartValue}（${unit}）` : lang.chartValue,
            lang.chartShare,
          ],
          rows: arcs.map((arc) => ({
            header: arc.path.join(' / '),
            cells: [format.number(arc.value, valueFormat), shareText(arc.value)],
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
