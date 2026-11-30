/**
 * 日历热力图：一天一格，一列是一周，按数值深浅着色，看一段时间里每天的活跃程度（提交次数、签到、工单量、发货量）。
 *
 *   <CalendarHeatmap aria-label="过去一年的工单量" data={tickets} date="day" value="count" />
 *   <CalendarHeatmap data={visits} date="date" value="pv" from="2026-01-01" to="2026-06-30" bins={4} />
 *
 * date 是 ISO 日期（'2026-10-20'，带时间的取日期部分），相同日期只取第一行。范围默认是到最后一天（没有数据时是今天）为止的
 * 52 周，from、to 可以指定；一周从哪天开始按语言（firstDayOfWeek 可以覆盖）。上方写月份，左侧写隔行的星期名。
 * 颜色是 color（默认 accent）按比例混进底色，bins 时分成几档；没有数据的日子是底色。下方是“少 → 多”的色带。
 * 悬停看日期与数值；读屏的数据表列出有数据的日子。
 * 部件见 calendarHeatmapRecipe（createUi / Provider 的 components.CalendarHeatmap 按它定制）。
 */
import { startOfWeek, type CalendarDate } from '@internationalized/date';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useComponent } from '../config/components';
import { useLang } from '../config/context';
import { useFormat, type NumericFormat } from '../config/lang/format';
import { colors } from '../config/theme/tokens';
import { useDateLocale } from '../date/date-locale';
import { Skeleton } from '../feedback/Skeleton';
import { parseIsoDate, toDayOfWeek, weekdayNames } from '../utils/data/date';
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

/** 一天：日期（ISO）、数值与颜色；row 是这一天对应的那一行数据（没有数据的日子没有） */
export interface CalendarHeatmapDay<T> {
  /** 这一天对应的那一行数据；没有数据的日子没有 */
  row: T | undefined;
  /** 日期（ISO，'2026-10-20'） */
  date: string;
  /** 数值；没有数据时没有 */
  value: NumericValue | undefined;
  /** 按数值取的颜色 */
  color: string;
}

/** 日历热力图自己的部件属性：盖在组件的样式上，几何（坐标、大小）由组件算 */
export interface CalendarHeatmapParts<T> {
  /** 绘图的 svg */
  propsSvg?: PartProps<'svg'>;
  /** 每一天的格子；可以按天给 */
  propsDay?: ChartItemPart<'rect', CalendarHeatmapDay<T>>;
  /** 上方的月份 */
  propsMonthLabel?: PartProps<'text'>;
  /** 左侧的星期名 */
  propsWeekdayLabel?: PartProps<'text'>;
  /** 下方的色带图例 */
  propsScale?: PartProps<'div', 'aria-hidden'>;
}

/** CalendarHeatmap 的选项：可以在 createUi / Provider 的 components.CalendarHeatmap.defaults 里统一设置 */
export interface CalendarHeatmapOptions {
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
  /** 分成几档（分级着色）；不写时连续着色 */
  bins?: number;
}

/** 未声明的属性落到外层 div（role="figure"）上，aria-label 是图表的名称 */
export interface CalendarHeatmapProps<T extends object>
  extends
    PartProps<'div', 'role' | 'aria-busy' | 'color'>,
    ChartFrameParts,
    CalendarHeatmapOptions,
    ChartTooltipParts,
    CalendarHeatmapParts<T> {
  /** 数据：每一行是一天 */
  data: readonly T[];
  /** 日期字段（ISO 日期；带时间的取日期部分） */
  date: keyof T & string;
  /** 数值字段 */
  value: NumericKey<T>;
  /** 从哪天开始（ISO 日期）；不写时是 to 往前 52 周 */
  from?: string;
  /** 到哪天为止（ISO 日期）；不写时是数据里最后一天，没有数据时是今天 */
  to?: string;
  /** 一周的第一天，0 是周日；不写时按语言 */
  firstDayOfWeek?: number;
  /** 数值的格式：提示框、色带、数据表共用 */
  valueFormat?: NumericFormat;
  /** 单位：显示在左上方，数值后面带上 */
  unit?: string;
  /** 绘图区的高度（数字按 px）；不写时刚好放下七行，一格的大小按宽度算（最大 16px） */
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
   * 点了一天（下钻）：参数是这一天；写了它时指针是手形。
   * 点图是鼠标的捷径：同样的去处在页面上还要有链接或按钮
   */
  onItemClick?: (day: CalendarHeatmapDay<T>) => void;
}

/**
 * 日历热力图的配方：部件 svg、content（进场淡入的一层）、day（每一天的格子）、monthLabel、weekdayLabel、
 * scale / scaleRamp（色带图例）、skeleton。档位：active（悬停的那天描边）。
 * 外层、提示框这些共用的部分见 chartRecipe（components.Chart）
 */
export const calendarHeatmapRecipe = css.recipe({
  name: 'CalendarHeatmap',
  parts: ['svg', 'content', 'day', 'monthLabel', 'weekdayLabel', 'scale', 'scaleRamp', 'skeleton'],
  base: {
    svg: [chartSvgStyles.svg],
    content: [chartSvgStyles.fadeIn],
    day: [chartSvgStyles.dimmable, { stroke: 'transparent', strokeWidth: 1.5 }],
    monthLabel: [chartSvgStyles.labelMuted, chartSvgStyles.noPointer],
    weekdayLabel: [chartSvgStyles.labelMuted, chartSvgStyles.noPointer],
    scale: {
      display: 'flex',
      alignItems: 'center',
      gap: '_sm',
      fontSize: '_xs',
      color: '_textMuted',
      fontVariantNumeric: 'tabular-nums',
    },
    scaleRamp: { flexGrow: 1, maxWidth: '10rem', height: '0.5rem', borderRadius: '_full' },
    // 形状是 Skeleton 的 fill
    skeleton: {},
  },
  variants: { active: { true: { day: { stroke: '_text' } }, false: {} } },
});

/** 日历热力图的部件（createUi / Provider 的 components.CalendarHeatmap.styles 按它定制） */
export type CalendarHeatmapPart = (typeof calendarHeatmapRecipe.parts)[number];

/** 一格最大多少（px）：宽屏上不把一年铺成巨大的方块 */
const MAX_CELL = 16;

/** 日历热力图 */
export const CalendarHeatmap = _component(
  <T extends object>({
    data,
    date,
    value,
    from,
    to,
    firstDayOfWeek,
    color,
    gap,
    bins,
    valueFormat,
    unit,
    height,
    legend = true,
    tooltip = true,
    loading = false,
    empty,
    onItemClick,
    propsSvg,
    propsDay,
    propsMonthLabel,
    propsWeekdayLabel,
    propsScale,
    ...rest
  }: CalendarHeatmapProps<T>) => {
    const lang = useLang();
    const format = useFormat();
    const locale = useDateLocale(() => ({ firstDayOfWeek }));
    const ui = useComponent(calendarHeatmapRecipe, () => ({ color, gap, bins }), {
      color: 'accent',
      gap: 2,
    });
    const area = usePlotArea();
    let hovered = _state.raw<{ index: number; x: number; y: number } | null>(null);
    const valueText = useChartValueText(() => ({ valueFormat, unit }));

    /** ISO 日期 → 那一行数据：相同的只取第一行 */
    const byDate = _derived.by(() => {
      const map = new Map<string, T>();
      for (const row of data) {
        const day = String(row[date] ?? '').slice(0, 10);
        if (parseIsoDate(day) && !map.has(day)) map.set(day, row);
      }
      return map;
    });
    const range = _derived.by((): { start: CalendarDate; end: CalendarDate } => {
      const last = [...byDate.keys()].sort().at(-1);
      const end = parseIsoDate(to) ?? parseIsoDate(last) ?? locale.today();
      const start = parseIsoDate(from) ?? end.subtract({ weeks: 52 }).add({ days: 1 });
      return { start, end };
    });
    /** 网格从范围第一天所在那周的第一天开始；一列一周 */
    const gridStart = _derived(
      startOfWeek(range.start, locale.week.locale, toDayOfWeek(locale.week.firstDayOfWeek)),
    );
    const extent = _derived.by((): readonly [number, number] | null => {
      const numbers = [...byDate.values()].flatMap((row) => {
        const amount = seriesValue(row, value);
        return amount === undefined ? [] : [toNumber(amount)];
      });
      return numbers.length ? [Math.min(...numbers), Math.max(...numbers)] : null;
    });
    /** 范围里的每一天，按日期先后 */
    const days = _derived.by((): CalendarHeatmapDay<T>[] => {
      const base = resolveColor(ui().options.color, 0);
      const [low, high] = extent ?? [0, 0];
      const result: CalendarHeatmapDay<T>[] = [];
      for (let day = range.start; day.compare(range.end) <= 0; day = day.add({ days: 1 })) {
        const iso = day.toString();
        const row = byDate.get(iso);
        const amount = row === undefined ? undefined : seriesValue(row, value);
        const ratio =
          amount === undefined ? 0 : high === low ? 1 : (toNumber(amount) - low) / (high - low);
        result.push({
          row,
          date: iso,
          value: amount,
          color:
            amount === undefined ? colors.fill : sequentialColor(base, ratio, ui().options.bins),
        });
      }
      return result;
    });

    const onPointermove = (event: PointerEvent) => (hovered = chartPointerHit(event, ['index']));
    function onClick(event: MouseEvent) {
      const hit = chartHit(event, ['index']);
      const day = hit && days[hit.index];
      if (day?.row !== undefined) onItemClick?.(day);
    }

    /**
     * 网格的排法：左侧隔行写星期名（第 2、4、6 行），上方写月份；一格多大按宽度（与写了 height 时的高度）算
     */
    function layout(width: number, height?: number) {
      const offset = range.start.compare(gridStart);
      const weeks = Math.max(1, Math.ceil((offset + days.length) / 7));
      const names = weekdayNames(locale.week.locale, {
        firstDayOfWeek: locale.week.firstDayOfWeek,
        format: 'short',
      });
      const left = Math.max(...names.map((name) => area.measure(name))) + 6;
      const top = area.textSize + 6;
      const byHeight = height === undefined ? MAX_CELL : (height - top) / 7;
      const cell = Math.max(4, Math.min(MAX_CELL, (width - left) / weeks, byHeight));
      return { offset, names, left, top, cell };
    }

    /** 不写 height 时绘图区刚好放下七行：窄的容器里不留大片空白 */
    const plotHeight = (): number | string => {
      if (height !== undefined) return height;
      if (!area.width) return 140;
      const { top, cell } = layout(area.width);
      return Math.ceil(top + cell * 7 + 2);
    };

    function renderPlot() {
      const { width, height: shownHeight } = area;
      const space = ui().options.gap;
      const s = ui().parts;
      const { offset, names, left, top, cell } = layout(
        width,
        height === undefined ? undefined : shownHeight,
      );
      const monthFormat = (iso: string) => format.date(iso, { month: 'short' });
      // 月份写在这个月的 1 日所在的那一列；离上一个月的名字太近时不写
      const months: { column: number; label: string }[] = [];
      days.forEach((day, index) => {
        const position = offset + index;
        if (day.date.endsWith('-01') || index === 0) {
          const column = Math.floor(position / 7);
          const label = monthFormat(day.date);
          const previous = months.at(-1);
          if (!previous || (column - previous.column) * cell >= area.measure(previous.label) + 6)
            months.push({ column, label });
        }
      });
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
            {months.map((month) => (
              <text
                key={`month-${month.column}`}
                {...chartNode<'text'>(s.monthLabel, s.monthLabel.sx, propsMonthLabel, {
                  x: svgNumber(left + month.column * cell),
                  y: svgNumber(top - 6),
                })}
              >
                {month.label}
              </text>
            ))}
            {names.map((name, line) =>
              line % 2 === 1 ? (
                <text
                  key={`weekday-${line}`}
                  {...chartNode<'text'>(s.weekdayLabel, s.weekdayLabel.sx, propsWeekdayLabel, {
                    x: svgNumber(left - 6),
                    y: svgNumber(top + (line + 0.5) * cell),
                    'text-anchor': 'end',
                    'dominant-baseline': 'central',
                  })}
                >
                  {name}
                </text>
              ) : null,
            )}
            {days.map((day, index) => {
              const position = offset + index;
              const layer = hovered?.index === index ? ui({ active: true }).parts.day : s.day;
              return (
                <rect
                  key={day.date}
                  {...chartNode<'rect'>(
                    layer,
                    [layer.sx, chartSvgStyles.fill(day.color)],
                    itemPart(propsDay, day),
                    {
                      'data-index': index,
                      x: svgNumber(left + Math.floor(position / 7) * cell + space / 2),
                      y: svgNumber(top + (position % 7) * cell + space / 2),
                      width: svgNumber(Math.max(1, cell - space)),
                      height: svgNumber(Math.max(1, cell - space)),
                      rx: svgNumber(Math.min(2, cell / 5)),
                    },
                  )}
                />
              );
            })}
          </g>
        </svg>
      );
    }

    const tip = (): ChartTip | null => {
      const current = hovered;
      const day = current && days[current.index];
      if (!tooltip || !current || !day) return null;
      return {
        x: current.x,
        y: current.y,
        content: chartTooltip(format.date(day.date, { dateStyle: 'full' }), [
          { label: lang.chartValue, color: day.color, value: valueText(day.value) },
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
        {...locale.rootAttrs()}
        unit={unit}
        height={plotHeight()}
        legend={[]}
        hiddenKeys={[]}
        onLegendToggle={() => {}}
        loading={loading}
        skeleton={<Skeleton shape="fill" sx={ui().parts.skeleton.sx} />}
        clickable={onItemClick != null}
        isEmpty={byDate.size === 0}
        empty={empty}
        footer={renderScale()}
        table={{
          columns: [lang.chartCategory, unit ? `${lang.chartValue}（${unit}）` : lang.chartValue],
          rows: days
            .filter((day) => day.value !== undefined)
            .map((day) => ({
              header: format.date(day.date),
              cells: [format.number(day.value!, valueFormat)],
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
