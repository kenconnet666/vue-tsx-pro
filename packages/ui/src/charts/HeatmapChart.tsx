/**
 * 热力图：行 × 列的矩阵，每格按数值深浅着色，一眼看出哪里多、哪里少（各时段的下单量、各仓各品类的库存、相关系数）。
 *
 *   <HeatmapChart aria-label="一周各时段的下单量" data={orders} x="hour" y="weekday" value="count" />
 *   <HeatmapChart data={stock} x="category" y="warehouse" value="qty" showValues bins={5} />
 *
 * x、y 是两个维度的字段，相同的 (x, y) 只取第一行；顺序按出现的先后，xOrder、yOrder 可以指定。
 * 颜色是 color（默认 accent）按比例混进底色，bins 时分成几档；没有数据的格子是底色。下方是“低 → 高”的色带。
 * 悬停看行、列与数值；读屏的数据表按行列出各格。数值可以是 number、bigint、Decimal，提示框与数据表按原值显示。
 * 部件见 heatmapChartRecipe（createUi / Provider 的 components.HeatmapChart 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useComponent } from '../config/components';
import { useLang } from '../config/context';
import { useFormat, type NumericFormat } from '../config/lang/format';
import { colors } from '../config/theme/tokens';
import { Skeleton } from '../feedback/Skeleton';
import { svgNumber } from '../utils/data/number';
import { toNumber, type NumericValue } from '../utils/data/numeric';
import { elementProps, type PartProps } from '../utils/props';
import { ChartColorScale, sequentialColor } from './color-scale';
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
import { resolveColor, seriesValue, type ChartColor, type NumericKey } from './series';

/** 一格：行、列的名字，数值与颜色；row 是这一格对应的那一行数据（没有数据的格子没有） */
export interface HeatmapCell<T> {
  /** 这一格对应的那一行数据；没有数据的格子没有 */
  row: T | undefined;
  /** 列的名字 */
  x: string;
  /** 行的名字 */
  y: string;
  /** 数值；没有数据时没有 */
  value: NumericValue | undefined;
  /** 按数值取的颜色 */
  color: string;
}

/** 热力图自己的部件属性：盖在组件的样式上，几何（坐标、大小）由组件算 */
export interface HeatmapChartParts<T> {
  /** 绘图的 svg */
  propsSvg?: PartProps<'svg'>;
  /** 格子；可以按格子给 */
  propsCell?: ChartItemPart<'rect', HeatmapCell<T>>;
  /** 格子里的数值（showValues） */
  propsCellValue?: PartProps<'text'>;
  /** 上方的列名 */
  propsXLabel?: PartProps<'text'>;
  /** 左侧的行名 */
  propsYLabel?: PartProps<'text'>;
  /** 下方的色带图例 */
  propsScale?: PartProps<'div', 'aria-hidden'>;
}

/** HeatmapChart 的选项：可以在 createUi / Provider 的 components.HeatmapChart.defaults 里统一设置 */
export interface HeatmapChartOptions {
  /**
   * 基色：色板名、语义色或 CSS 颜色
   * @default 'accent'
   */
  color?: ChartColor;
  /**
   * 格子之间的空（px）
   * @default 2
   */
  gap?: number;
  /**
   * 格子里写数值（放得下时）
   * @default false
   */
  showValues?: boolean;
  /** 分成几档（分级着色，相邻两档差别明显）；不写时连续着色 */
  bins?: number;
}

/** 未声明的属性落到外层 div（role="figure"）上，aria-label 是图表的名称 */
export interface HeatmapChartProps<T extends object>
  extends
    PartProps<'div', 'role' | 'aria-busy' | 'color'>,
    ChartFrameParts,
    HeatmapChartOptions,
    ChartTooltipParts,
    HeatmapChartParts<T> {
  /** 数据：每一行是一格 */
  data: readonly T[];
  /** 列（横向）的字段 */
  x: keyof T & string;
  /** 行（纵向）的字段 */
  y: keyof T & string;
  /** 数值字段 */
  value: NumericKey<T>;
  /** 列的顺序；不写时按出现的先后，没列出的排在后面 */
  xOrder?: readonly string[];
  /** 行的顺序；不写时按出现的先后，没列出的排在后面 */
  yOrder?: readonly string[];
  /** 数值的格式：格子里的数、提示框、色带、数据表共用 */
  valueFormat?: NumericFormat;
  /** 单位：显示在左上方，数值后面带上 */
  unit?: string;
  /**
   * 绘图区的高度；数字按 px
   * @default 280
   */
  height?: number | string;
  /**
   * 下方的色带图例
   * @default true
   */
  legend?: boolean;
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
   * 点了一格（下钻）：参数是这一格；写了它时指针是手形。
   * 点图是鼠标的捷径：同样的去处在页面上还要有链接或按钮
   */
  onItemClick?: (cell: HeatmapCell<T>) => void;
}

/**
 * 热力图的配方：部件 svg、content（进场淡入的一层）、cell（格子）、cellValue（格子里的数）、xLabel、yLabel、
 * scale / scaleRamp（色带图例）、skeleton。档位：active（悬停的格子描边）。
 * 外层、提示框这些共用的部分见 chartRecipe（components.Chart）
 */
export const heatmapChartRecipe = css.recipe({
  name: 'HeatmapChart',
  parts: [
    'svg',
    'content',
    'cell',
    'cellValue',
    'xLabel',
    'yLabel',
    'scale',
    'scaleRamp',
    'skeleton',
  ],
  base: {
    svg: [chartSvgStyles.svg],
    content: [chartSvgStyles.fadeIn],
    cell: [chartSvgStyles.dimmable, { stroke: 'transparent', strokeWidth: 1.5 }],
    cellValue: [chartSvgStyles.label, chartSvgStyles.halo, chartSvgStyles.noPointer],
    xLabel: [chartSvgStyles.labelMuted, chartSvgStyles.noPointer],
    yLabel: [chartSvgStyles.labelMuted, chartSvgStyles.noPointer],
    scale: {
      display: 'flex',
      alignItems: 'center',
      gap: '_sm',
      fontSize: '_xs',
      color: '_textMuted',
      fontVariantNumeric: 'tabular-nums',
    },
    scaleRamp: { flexGrow: 1, maxWidth: '16rem', height: '0.5rem', borderRadius: '_full' },
    // 形状是 Skeleton 的 fill
    skeleton: {},
  },
  variants: { active: { true: { cell: { stroke: '_text' } }, false: {} } },
});

/** 热力图的部件（createUi / Provider 的 components.HeatmapChart.styles 按它定制） */
export type HeatmapChartPart = (typeof heatmapChartRecipe.parts)[number];

/** 两个维度的名字：给了顺序按它，没列出的按出现的先后接在后面 */
function categories(values: readonly string[], order?: readonly string[]): string[] {
  const seen = new Set(values);
  const ordered = (order ?? []).filter((item) => seen.has(item));
  const rest = [...seen].filter((item) => !ordered.includes(item));
  return [...ordered, ...rest];
}

/** 左边行名最多占多宽（px）：再长的截短，悬停看全 */
const Y_LABEL_MAX = 160;

/** 热力图 */
export const HeatmapChart = _component(
  <T extends object>({
    data,
    x,
    y,
    value,
    xOrder,
    yOrder,
    color,
    gap,
    showValues,
    bins,
    valueFormat,
    unit,
    height = 280,
    legend = true,
    tooltip = true,
    loading = false,
    empty,
    onItemClick,
    propsSvg,
    propsCell,
    propsCellValue,
    propsXLabel,
    propsYLabel,
    propsScale,
    ...rest
  }: HeatmapChartProps<T>) => {
    const lang = useLang();
    const format = useFormat();
    const ui = useComponent(heatmapChartRecipe, () => ({ color, gap, showValues, bins }), {
      color: 'accent',
      gap: 2,
      showValues: false,
    });
    const area = usePlotArea();
    let hovered = _state.raw<{ index: number; x: number; y: number } | null>(null);
    const valueText = useChartValueText(() => ({ valueFormat, unit }));

    const xs = _derived(
      categories(
        data.map((row) => String(row[x] ?? '')),
        xOrder,
      ),
    );
    const ys = _derived(
      categories(
        data.map((row) => String(row[y] ?? '')),
        yOrder,
      ),
    );
    /** (行, 列) → 那一行数据：相同的只取第一行 */
    const byCell = _derived.by(() => {
      const map = new Map<string, T>();
      for (const row of data) {
        const key = `${String(row[y] ?? '')}\0${String(row[x] ?? '')}`;
        if (!map.has(key)) map.set(key, row);
      }
      return map;
    });
    const extent = _derived.by((): readonly [number, number] | null => {
      const numbers = data.flatMap((row) => {
        const amount = seriesValue(row, value);
        return amount === undefined ? [] : [toNumber(amount)];
      });
      return numbers.length ? [Math.min(...numbers), Math.max(...numbers)] : null;
    });
    /** 全部格子：一行一行、从左到右 */
    const cells = _derived.by((): HeatmapCell<T>[] => {
      const base = resolveColor(ui().options.color, 0);
      const [low, high] = extent ?? [0, 0];
      return ys.flatMap((rowName) =>
        xs.map((columnName) => {
          const row = byCell.get(`${rowName}\0${columnName}`);
          const amount = row === undefined ? undefined : seriesValue(row, value);
          const ratio =
            amount === undefined ? 0 : high === low ? 1 : (toNumber(amount) - low) / (high - low);
          return {
            row,
            x: columnName,
            y: rowName,
            value: amount,
            color:
              amount === undefined ? colors.fill : sequentialColor(base, ratio, ui().options.bins),
          };
        }),
      );
    });

    const onPointermove = (event: PointerEvent) => (hovered = chartPointerHit(event, ['index']));
    function onClick(event: MouseEvent) {
      const hit = chartHit(event, ['index']);
      const cell = hit && cells[hit.index];
      if (cell?.row !== undefined) onItemClick?.(cell);
    }

    function renderPlot() {
      const { width, height } = area;
      const { gap: space, showValues: withValues } = ui().options;
      const s = ui().parts;
      const left = Math.min(Y_LABEL_MAX, Math.max(0, ...ys.map((name) => area.measure(name))) + 8);
      const top = area.textSize + 8;
      const cellWidth = Math.max(0, (width - left) / Math.max(xs.length, 1));
      const cellHeight = Math.max(0, (height - top) / Math.max(ys.length, 1));
      // 列名放不下时隔几列写一个
      const widest = Math.max(0, ...xs.map((name) => area.measure(name)));
      const every = Math.max(1, Math.ceil((widest + 8) / Math.max(cellWidth, 1)));
      const radius = Math.min(3, cellWidth / 4, cellHeight / 4);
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
          <g {...elementProps(s.content)}>
            {xs.map((name, column) =>
              column % every ? null : (
                <text
                  key={`x-${name}`}
                  {...chartNode<'text'>(s.xLabel, s.xLabel.sx, propsXLabel, {
                    x: svgNumber(left + (column + 0.5) * cellWidth),
                    y: svgNumber(top - 8),
                    'text-anchor': 'middle',
                  })}
                >
                  {name}
                </text>
              ),
            )}
            {ys.map((name, line) => (
              <text
                key={`y-${name}`}
                {...chartNode<'text'>(s.yLabel, s.yLabel.sx, propsYLabel, {
                  x: svgNumber(left - 8),
                  y: svgNumber(top + (line + 0.5) * cellHeight),
                  'text-anchor': 'end',
                  'dominant-baseline': 'central',
                })}
              >
                {area.truncate(name, left - 8)}
              </text>
            ))}
            {cells.map((cell, index) => {
              const column = index % xs.length;
              const line = Math.floor(index / xs.length);
              const active = hovered?.index === index;
              const layer = active ? ui({ active: true }).parts.cell : s.cell;
              const cellX = left + column * cellWidth + space / 2;
              const cellY = top + line * cellHeight + space / 2;
              const boxWidth = Math.max(0, cellWidth - space);
              const boxHeight = Math.max(0, cellHeight - space);
              const label = cell.value === undefined ? '' : format.number(cell.value, valueFormat);
              return [
                <rect
                  key={`cell-${index}`}
                  {...chartNode<'rect'>(
                    layer,
                    [layer.sx, chartSvgStyles.fill(cell.color)],
                    itemPart(propsCell, cell),
                    {
                      'data-index': index,
                      x: svgNumber(cellX),
                      y: svgNumber(cellY),
                      width: svgNumber(boxWidth),
                      height: svgNumber(boxHeight),
                      rx: svgNumber(radius),
                    },
                  )}
                />,
                withValues &&
                  label &&
                  boxWidth >= area.measure(label) + 6 &&
                  boxHeight >= area.textSize + 4 && (
                    <text
                      key={`value-${index}`}
                      {...chartNode<'text'>(s.cellValue, s.cellValue.sx, propsCellValue, {
                        x: svgNumber(cellX + boxWidth / 2),
                        y: svgNumber(cellY + boxHeight / 2),
                        'text-anchor': 'middle',
                        'dominant-baseline': 'central',
                      })}
                    >
                      {label}
                    </text>
                  ),
              ];
            })}
          </g>
        </svg>
      );
    }

    const tip = (): ChartTip | null => {
      const current = hovered;
      const cell = current && cells[current.index];
      if (!tooltip || !current || !cell) return null;
      return {
        x: current.x,
        y: current.y,
        content: chartTooltip(`${cell.y} · ${cell.x}`, [
          { label: lang.chartValue, color: cell.color, value: valueText(cell.value) },
        ]),
      };
    };

    function renderScale(): VNodeChild {
      if (!legend || !extent) return null;
      const base = resolveColor(ui().options.color, 0);
      const s = ui().parts;
      return (
        <ChartColorScale
          low={format.number(extent[0], valueFormat)}
          high={format.number(extent[1], valueFormat)}
          stops={[sequentialColor(base, 0), sequentialColor(base, 0.5), sequentialColor(base, 1)]}
          parts={{ scale: s.scale, scaleRamp: s.scaleRamp }}
          propsScale={propsScale}
        />
      );
    }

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
        footer={renderScale()}
        table={{
          columns: [lang.chartCategory, ...xs],
          rows: ys.map((rowName, line) => ({
            header: rowName,
            cells: xs.map((_name, column) => {
              const cell = cells[line * xs.length + column];
              return cell?.value === undefined
                ? lang.emptyValue
                : format.number(cell.value, valueFormat);
            }),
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
