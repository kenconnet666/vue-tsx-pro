/**
 * 箱线图：每个类目一组数值，画成箱子与须——箱子是中间一半（上、下四分位），中间的线是中位数，须伸到不算离群的最远处，
 * 须外的点是离群值。几组数值的分布放在一起比（各供应商的交付天数、各渠道的客单价、各班组的工时）。
 *
 *   <BoxPlotChart aria-label="各供应商的交付天数" data={suppliers} index="name" values="days" unit="天" />
 *   <BoxPlotChart data={groups} index="team" values={(row) => row.samples.map((s) => s.hours)} whiskers="minmax" />
 *
 * values 是每一行里的一组数（字段名或函数），空值不算。四分位按线性插值（同 Excel 的 QUARTILE.INC、numpy 的默认）；
 * whiskers="tukey"（默认）时须伸到 1.5 倍四分位距以内的最远一个数，外面的画成离群点；"minmax" 时须到最小、最大值。
 * 悬停一个类目看五个数与离群值的个数；读屏的数据表列出每个类目的五个数。
 * 部件见 boxPlotChartRecipe（createUi / Provider 的 components.BoxPlotChart 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useComponent } from '../config/components';
import { useLang } from '../config/context';
import { useFormat, type NumericFormat } from '../config/lang/format';
import { Skeleton } from '../feedback/Skeleton';
import { svgNumber } from '../utils/data/number';
import { toNumber, type NumericValue } from '../utils/data/numeric';
import { elementProps, type PartProps } from '../utils/props';
import { tint } from './color-scale';
import { ChartFrame, chartTooltip, useChartValueText, type ChartFrameParts } from './frame';
import {
  ChartTooltipBox,
  chartAxis,
  chartHit,
  chartNode,
  chartPointerHit,
  chartSvgStyles,
  itemPart,
  usePlotArea,
  type ChartAxisParts,
  type ChartItemPart,
  type ChartTip,
  type ChartTooltipParts,
} from './plot';
import { linearScale, linearTicks, niceDomain } from './scale';
import { resolveColor, type ChartColor } from './series';

/** 一组数值的五个数与离群值 */
export interface BoxPlotStats {
  /** 须的下端 */
  min: number;
  /** 下四分位 */
  q1: number;
  /** 中位数 */
  median: number;
  /** 上四分位 */
  q3: number;
  /** 须的上端 */
  max: number;
  /** 须外的离群值 */
  outliers: number[];
  /** 一共几个数 */
  count: number;
}

/** 一个类目：那一行数据、名字与它的统计 */
export interface BoxPlotItem<T> {
  /** 那一行数据 */
  row: T;
  /** 这一行在 data 里的位置 */
  index: number;
  /** 类目的名字 */
  name: string;
  /** 五数概括与离群值；没有数值时 null */
  stats: BoxPlotStats | null;
}

/** 须伸到哪 */
export interface BoxPlotWhiskers {
  /** 1.5 倍四分位距以内最远的数，外面的画成离群点（默认） */
  tukey: unknown;
  /** 最小、最大值，不画离群点 */
  minmax: unknown;
}

/** 箱线图自己的部件属性：盖在组件的样式上，几何（坐标、大小）由组件算 */
export interface BoxPlotChartParts<T> extends ChartAxisParts {
  /** 绘图的 svg */
  propsSvg?: PartProps<'svg'>;
  /** 箱子；可以按类目给 */
  propsBox?: ChartItemPart<'rect', BoxPlotItem<T>>;
  /** 中位数的线 */
  propsMedian?: PartProps<'line'>;
  /** 须（竖线与两头的短横线） */
  propsWhisker?: PartProps<'line'>;
  /** 离群点 */
  propsOutlier?: PartProps<'circle'>;
}

/** BoxPlotChart 的选项：可以在 createUi / Provider 的 components.BoxPlotChart.defaults 里统一设置 */
export interface BoxPlotChartOptions {
  /**
   * 颜色：色板名、语义色或 CSS 颜色
   * @default 'accent'
   */
  color?: ChartColor;
  /**
   * 箱子占一格宽的多少
   * @default 0.5
   */
  boxWidth?: number;
  /**
   * 须伸到哪
   * @default 'tukey'
   */
  whiskers?: keyof BoxPlotWhiskers;
}

/** 未声明的属性落到外层 div（role="figure"）上，aria-label 是图表的名称 */
/** 值是一组数（可以夹着空值）的字段名 */
export type NumericListKey<T> = {
  [K in keyof T]-?: NonNullable<T[K]> extends readonly (NumericValue | null | undefined)[]
    ? K
    : never;
}[keyof T] &
  string;

/** 箱线图的属性；未声明的属性落到外层 div 上 */
export interface BoxPlotChartProps<T extends object>
  extends
    PartProps<'div', 'role' | 'aria-busy' | 'color'>,
    ChartFrameParts,
    BoxPlotChartOptions,
    ChartTooltipParts,
    BoxPlotChartParts<T> {
  /** 数据：每一行是一个类目 */
  data: readonly T[];
  /** 类目字段：横轴的刻度、提示框的标题、数据表的第一列 */
  index: keyof T & string;
  /** 每一行的一组数：字段名（值是数组）或函数 */
  values: NumericListKey<T> | ((row: T) => readonly (NumericValue | null | undefined)[]);
  /** 数值的格式：刻度、提示框、数据表共用 */
  valueFormat?: NumericFormat;
  /** 单位：显示在左上方，数值后面带上 */
  unit?: string;
  /**
   * 绘图区的高度；数字按 px
   * @default 300
   */
  height?: number | string;
  /**
   * 横向的网格线
   * @default true
   */
  grid?: boolean;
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
  /**
   * 点了一个类目（下钻）：参数是这一项；写了它时指针是手形。
   * 点图是鼠标的捷径：同样的去处在页面上还要有链接或按钮
   */
  onItemClick?: (item: BoxPlotItem<T>) => void;
}

/**
 * 箱线图的配方：部件 svg、content（进场淡入的一层）、hit（每一格透明的悬停区域）、box、median、whisker、outlier、skeleton。
 * 档位：active（悬停的类目）。外层、提示框这些共用的部分见 chartRecipe（components.Chart）
 */
export const boxPlotChartRecipe = css.recipe({
  name: 'BoxPlotChart',
  parts: ['svg', 'content', 'hit', 'box', 'median', 'whisker', 'outlier', 'skeleton'],
  base: {
    svg: [chartSvgStyles.svg, { touchAction: 'pan-y' }],
    content: [chartSvgStyles.fadeIn],
    hit: { fill: 'transparent' },
    box: [chartSvgStyles.dimmable, { strokeWidth: 1.5 }],
    median: { strokeWidth: 2, pointerEvents: 'none' },
    whisker: { strokeWidth: 1.5, pointerEvents: 'none' },
    outlier: { fill: 'none', strokeWidth: 1.5, pointerEvents: 'none' },
    // 形状是 Skeleton 的 fill
    skeleton: {},
  },
  variants: { active: { true: { hit: { fill: '_fill' } }, false: {} } },
});

/** 箱线图的部件（createUi / Provider 的 components.BoxPlotChart.styles 按它定制） */
export type BoxPlotChartPart = (typeof boxPlotChartRecipe.parts)[number];

/** 排好序的数组的 p 分位（线性插值，同 Excel 的 PERCENTILE.INC） */
function quantile(sorted: readonly number[], p: number): number {
  const position = (sorted.length - 1) * p;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  return sorted[lower]! + (sorted[upper]! - sorted[lower]!) * (position - lower);
}

/** 一组数的五个数与离群值；没有数时是 null @internal */
export function boxPlotStats(
  values: readonly number[],
  whiskers: keyof BoxPlotWhiskers = 'tukey',
): BoxPlotStats | null {
  const sorted = values.filter(Number.isFinite).toSorted((a, b) => a - b);
  if (!sorted.length) return null;
  const q1 = quantile(sorted, 0.25);
  const median = quantile(sorted, 0.5);
  const q3 = quantile(sorted, 0.75);
  if (whiskers === 'minmax')
    return {
      min: sorted[0]!,
      q1,
      median,
      q3,
      max: sorted.at(-1)!,
      outliers: [],
      count: sorted.length,
    };
  const reach = (q3 - q1) * 1.5;
  const inside = sorted.filter((value) => value >= q1 - reach && value <= q3 + reach);
  return {
    min: inside[0] ?? q1,
    q1,
    median,
    q3,
    max: inside.at(-1) ?? q3,
    outliers: sorted.filter((value) => value < q1 - reach || value > q3 + reach),
    count: sorted.length,
  };
}

/** 箱线图 */
export const BoxPlotChart = _component(
  <T extends object>({
    data,
    index,
    values,
    color,
    boxWidth,
    whiskers,
    valueFormat,
    unit,
    height = 300,
    grid = true,
    tooltip = true,
    loading = false,
    empty,
    onItemClick,
    propsSvg,
    propsBox,
    propsMedian,
    propsWhisker,
    propsOutlier,
    propsGrid,
    propsTick,
    ...rest
  }: BoxPlotChartProps<T>) => {
    const lang = useLang();
    const format = useFormat();
    const ui = useComponent(boxPlotChartRecipe, () => ({ color, boxWidth, whiskers }), {
      color: 'accent',
      boxWidth: 0.5,
      whiskers: 'tukey',
    });
    const area = usePlotArea();
    let hovered = _state.raw<{ index: number; x: number; y: number } | null>(null);
    const valueText = useChartValueText(() => ({ valueFormat, unit }));
    const numberText = (value: number) => format.number(value, valueFormat);

    const items = _derived.by((): BoxPlotItem<T>[] =>
      data.map((row, position) => {
        const raw =
          typeof values === 'function'
            ? values(row)
            : ((row[values] ?? []) as readonly (NumericValue | null | undefined)[]);
        const numbers = raw.flatMap((value) => (value == null ? [] : [toNumber(value)]));
        return {
          row,
          index: position,
          name: String(row[index] ?? ''),
          stats: boxPlotStats(numbers, ui().options.whiskers),
        };
      }),
    );

    const onPointermove = (event: PointerEvent) => (hovered = chartPointerHit(event, ['index']));
    function onClick(event: MouseEvent) {
      const hit = chartHit(event, ['index']);
      const item = hit && items[hit.index];
      if (item) onItemClick?.(item);
    }

    function renderPlot() {
      const { width, height } = area;
      const s = ui().parts;
      const base = resolveColor(ui().options.color, 0);
      const all = items.flatMap((item) =>
        item.stats ? [item.stats.min, item.stats.max, ...item.stats.outliers] : [],
      );
      const [low, high] = niceDomain([Math.min(...all, 0), Math.max(...all, 0)]);
      const ticks = linearTicks(low, high);
      const left = Math.max(0, ...ticks.map((tick) => area.measure(numberText(tick)))) + 8;
      const bottom = area.textSize + 10;
      const plot = {
        left,
        top: 6,
        width: Math.max(0, width - left),
        height: Math.max(0, height - bottom - 6),
      };
      const scale = linearScale([low, high], [plot.top + plot.height, plot.top]);
      const band = plot.width / Math.max(items.length, 1);
      const box = Math.max(4, band * Math.min(Math.max(ui().options.boxWidth, 0.1), 1));
      const stroke = chartSvgStyles.stroke(base);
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
          {chartAxis({
            side: 'left',
            ticks: ticks.map((tick) => ({ position: scale(tick), label: numberText(tick) })),
            plot,
            grid,
            parts: { propsGrid, propsTick },
          })}
          {chartAxis({
            side: 'bottom',
            ticks: items.map((item, position) => ({
              position: plot.left + (position + 0.5) * band,
              label: area.truncate(item.name, band - 4),
            })),
            plot,
          })}
          <g {...elementProps(s.content)}>
            {items.map((item, position) => {
              const center = plot.left + (position + 0.5) * band;
              const active = hovered?.index === position;
              const hit = active ? ui({ active: true }).parts.hit : s.hit;
              const stats = item.stats;
              return (
                <g key={item.name}>
                  <rect
                    {...chartNode<'rect'>(hit, hit.sx, undefined, {
                      'data-index': position,
                      x: svgNumber(plot.left + position * band),
                      y: plot.top,
                      width: svgNumber(band),
                      height: plot.height,
                    })}
                  />
                  {stats && (
                    <>
                      {[
                        [stats.min, stats.q1],
                        [stats.q3, stats.max],
                      ].map(([from, to], line) => (
                        <line
                          key={`whisker-${line}`}
                          {...chartNode<'line'>(s.whisker, [s.whisker.sx, stroke], propsWhisker, {
                            x1: svgNumber(center),
                            x2: svgNumber(center),
                            y1: svgNumber(scale(from!)),
                            y2: svgNumber(scale(to!)),
                          })}
                        />
                      ))}
                      {[stats.min, stats.max].map((end, cap) => (
                        <line
                          key={`cap-${cap}`}
                          {...chartNode<'line'>(s.whisker, [s.whisker.sx, stroke], propsWhisker, {
                            x1: svgNumber(center - box / 4),
                            x2: svgNumber(center + box / 4),
                            y1: svgNumber(scale(end)),
                            y2: svgNumber(scale(end)),
                          })}
                        />
                      ))}
                      <rect
                        {...chartNode<'rect'>(
                          s.box,
                          [
                            s.box.sx,
                            stroke,
                            chartSvgStyles.fill(tint(base, 24)),
                            hovered !== null && !active && chartSvgStyles.dimmed,
                          ],
                          itemPart(propsBox, item),
                          {
                            x: svgNumber(center - box / 2),
                            y: svgNumber(scale(stats.q3)),
                            width: svgNumber(box),
                            height: svgNumber(Math.max(1, scale(stats.q1) - scale(stats.q3))),
                            rx: 2,
                          },
                        )}
                      />
                      <line
                        {...chartNode<'line'>(s.median, [s.median.sx, stroke], propsMedian, {
                          x1: svgNumber(center - box / 2),
                          x2: svgNumber(center + box / 2),
                          y1: svgNumber(scale(stats.median)),
                          y2: svgNumber(scale(stats.median)),
                        })}
                      />
                      {stats.outliers.map((value, dot) => (
                        <circle
                          key={`outlier-${dot}`}
                          {...chartNode<'circle'>(s.outlier, [s.outlier.sx, stroke], propsOutlier, {
                            cx: svgNumber(center),
                            cy: svgNumber(scale(value)),
                            r: 2.5,
                          })}
                        />
                      ))}
                    </>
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
      const item = current && items[current.index];
      if (!tooltip || !current || !item?.stats) return null;
      const { stats } = item;
      const base = resolveColor(ui().options.color, 0);
      const rows = [
        { label: lang.chartMax, value: stats.max },
        { label: lang.chartQ3, value: stats.q3 },
        { label: lang.chartMedian, value: stats.median },
        { label: lang.chartQ1, value: stats.q1 },
        { label: lang.chartMin, value: stats.min },
      ].map((row) => ({ label: row.label, color: base, value: valueText(row.value) }));
      if (stats.outliers.length)
        rows.push({
          label: lang.chartOutliers,
          color: 'transparent',
          value: String(stats.outliers.length),
        });
      return { x: current.x, y: current.y, content: chartTooltip(item.name, rows) };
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
        clickable={onItemClick != null}
        isEmpty={data.length === 0}
        empty={empty}
        table={{
          columns: [
            lang.chartCategory,
            lang.chartMin,
            lang.chartQ1,
            lang.chartMedian,
            lang.chartQ3,
            lang.chartMax,
          ],
          rows: items.map((item) => ({
            header: item.name,
            cells: item.stats
              ? [
                  item.stats.min,
                  item.stats.q1,
                  item.stats.median,
                  item.stats.q3,
                  item.stats.max,
                ].map(numberText)
              : Array.from({ length: 5 }, () => lang.emptyValue),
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
