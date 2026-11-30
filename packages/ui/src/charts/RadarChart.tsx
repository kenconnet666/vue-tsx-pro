/**
 * 雷达图：几个维度上同时比较几个对象（供应商的质量、交期、价格、服务评分，方案的各项指标）。
 * 每个维度一根轴，从中心往外是 0 到 max；每个系列连成一个多边形，填一层浅色。
 *
 *   <RadarChart
 *     aria-label="供应商评分"
 *     data={[{ dimension: '质量', huachen: 86, hengyuan: 78 }, …]}
 *     index="dimension"
 *     series={[{ key: 'huachen', label: '华辰精密' }, { key: 'hengyuan', label: '恒远五金' }]}
 *     max={100}
 *   />
 *
 * SVG 按固定的画布画、随绘图区缩放；外层结构（图例、单位、加载与空状态、给读屏的数据表）同其他图表。
 * 悬停一个维度时那根轴加粗，各系列在这一维的数值标在顶点旁边；点图例隐藏系列。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useLang } from '../config/context';
import { useFormat, type NumericFormat } from '../config/lang/format';
import { t } from '../config/theme/tokens';
import { Skeleton } from '../feedback/Skeleton';
import { elementProps, type PartProps } from '../utils/props';
import { niceStep } from './scale';
import { ChartFrame, type ChartFrameParts } from './frame';
import { chartNode, chartSvgStyles, itemPart, type ChartItemPart } from './plot';
import {
  resolveSeries,
  seriesNumber,
  seriesValue,
  type ChartSeries,
  type ResolvedSeries,
} from './series';
import type { NumericValue } from '../utils/data/numeric';
import { svgNumber } from '../utils/data/number';
import { useComponent } from '../config/components';

/** 一个维度（一根轴）：那一行数据、它的位置和名字 */
export interface RadarAxis<T> {
  /** 那一行数据 */
  row: T;
  /** 在 data 里的位置 */
  index: number;
  /** 维度的名字 */
  label: string;
}

/** 一个系列在一个维度上的点 */
export interface RadarPoint<T> {
  /** 哪个系列 */
  series: ResolvedSeries<T>;
  /** 哪个维度 */
  axis: RadarAxis<T>;
  /** 数值；没有数值时没有 */
  value: NumericValue | undefined;
}

/** 雷达图自己的部件属性：盖在组件的样式上，几何（坐标、半径）由组件算 */
export interface RadarChartParts<T> {
  /** 绘图的 svg */
  propsSvg?: PartProps<'svg'>;
  /** 网格：polygon 网格是多边形，circle 网格是圆，属性一样落上去 */
  propsGrid?: PartProps<'polygon'>;
  /** 每个维度的轴线；可以按维度给 */
  propsSpoke?: ChartItemPart<'line', RadarAxis<T>>;
  /** 维度名；可以按维度给 */
  propsLabel?: ChartItemPart<'text', RadarAxis<T>>;
  /** 刻度文字 */
  propsTick?: PartProps<'text'>;
  /** 每个系列的多边形；可以按系列给 */
  propsArea?: ChartItemPart<'polygon', ResolvedSeries<T>>;
  /** 顶点；可以按点给 */
  propsVertex?: ChartItemPart<'circle', RadarPoint<T>>;
  /** 悬停维度时顶点旁的数值；可以按点给 */
  propsValue?: ChartItemPart<'text', RadarPoint<T>>;
}

/** 未声明的属性落到外层 div（role="figure"）上；aria-label 是图表的名称 */
export interface RadarChartProps<T extends object>
  extends PartProps<'div', 'role' | 'aria-busy'>, ChartFrameParts, RadarChartParts<T> {
  /** 数据：每一行是一个维度（质量、交期…） */
  data: readonly T[];
  /** 维度名的字段 */
  index: keyof T & string;
  /** 系列：每个系列连成一个多边形 */
  series: readonly ChartSeries<T>[];
  /** 轴的最大值；不写时按数据取一个整齐的值 */
  max?: number;
  /**
   * 网格的圈数
   * @default 4
   */
  levels?: number;
  /** 网格画成多边形（默认）或圆 */
  grid?: 'polygon' | 'circle';
  /** 数值的格式：刻度、顶点旁的数值、数据表共用 */
  valueFormat?: NumericFormat;
  /** 单位：显示在左上方 */
  unit?: string;
  /**
   * 绘图区的高度；数字按 px
   * @default 300
   */
  height?: number | string;
  /** 图例：默认多于一个系列时显示 */
  legend?: boolean;
  /** 隐藏的系列：点图例时写回，父级可以写 _hiddenSeries={keys} */
  _hiddenSeries?: string[];
  /** 加载中：绘图区显示骨架 */
  loading?: boolean;
  /** 没有数据时显示的内容 */
  empty?: VNodeChild;
}

/**
 * 雷达图的配方：部件 svg、grid（一圈圈的网格）、spoke（轴线）、label（维度名）、tick（刻度）、area（系列的多边形）、
 * vertex（顶点）、value（悬停维度上的数值）、sector（悬停用的透明扇区）、skeleton。档位 active：悬停的那个维度。
 * 外层、图例、提示框这些共用的部分见 chartRecipe（components.Chart）
 */
export const radarChartRecipe = css.recipe({
  name: 'RadarChart',
  parts: ['svg', 'grid', 'spoke', 'label', 'tick', 'area', 'vertex', 'value', 'sector', 'skeleton'],
  base: {
    svg: { display: 'block', width: '100%', height: '100%', overflow: 'visible', direction: 'ltr' },
    grid: { fill: 'none', stroke: '_borderMuted', strokeWidth: 1 },
    spoke: { stroke: '_borderMuted', strokeWidth: 1 },
    // 画布按 viewBox 缩放（默认高度下是 1:1）：字号取主题 xs 的比例，跟着主题的字号变
    label: { fill: '_text', fontSize: `calc(${t.fontSizes.xs} * 11 / 12)` },
    tick: { fill: '_textMuted', fontSize: `calc(${t.fontSizes.xs} * 0.75)` },
    // 几个系列叠在一起：填充很浅，混在一起也不发灰
    area: { fillOpacity: 0.08, strokeWidth: 2, strokeLinejoin: 'round' },
    vertex: { strokeWidth: 0 },
    // 文字描一圈表面色的边：压在多边形上也看得清
    value: {
      fontSize: `calc(${t.fontSizes.xs} * 10 / 12)`,
      fontWeight: '_semibold',
      paintOrder: 'stroke',
      stroke: '_surface',
      strokeWidth: 3,
    },
    // 悬停用的扇区：透明，只接指针
    sector: { fill: 'transparent' },
    // 形状是 Skeleton 的 disc
    skeleton: {},
  },
  variants: {
    active: {
      true: {
        spoke: { stroke: '_textMuted', strokeWidth: 1.5 },
        label: { fontWeight: '_semibold' },
      },
      false: {},
    },
  },
});

/** 雷达图的部件（createUi / Provider 的 components.RadarChart.styles 按它定制） */
export type RadarChartPart = (typeof radarChartRecipe.parts)[number];

/** 按系列的颜色：多边形、顶点的描边与填充 */
const radarChartDynamicStyles = css.create({
  paint: (color: string) => ({ stroke: color, fill: color }),
});

// 画布：360 × 300，中心 (180, 150)，半径 108；文字在半径 124 的圈上
const WIDTH = 360;
const HEIGHT = 300;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const RADIUS = 108;
const LABEL_RADIUS = 124;

/** 第 index 个维度（共 count 个）、比例 ratio 处的点：第一个维度在正上方，顺时针 */
function polar(index: number, count: number, ratio: number) {
  const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
  return {
    x: svgNumber(CX + Math.cos(angle) * RADIUS * ratio),
    y: svgNumber(CY + Math.sin(angle) * RADIUS * ratio),
    angle,
  };
}

/** 雷达图 */
export const RadarChart = _component(
  <T extends object>({
    data,
    index,
    series,
    max,
    levels = 4,
    grid = 'polygon',
    valueFormat,
    unit,
    height = 300,
    legend,
    _hiddenSeries: hiddenSeries = _bindable<string[]>([]),
    loading = false,
    empty,
    propsSvg,
    propsGrid,
    propsSpoke,
    propsLabel,
    propsTick,
    propsArea,
    propsVertex,
    propsValue,
    ...rest
  }: RadarChartProps<T>) => {
    const lang = useLang();
    const format = useFormat();
    const ui = useComponent(radarChartRecipe, () => ({}));
    const resolved = _derived(resolveSeries(series));
    const visible = _derived(resolved.filter((item) => !hiddenSeries.includes(item.key)));
    // 悬停的维度
    let active = _state<number | null>(null);

    function toggle(key: string) {
      hiddenSeries = hiddenSeries.includes(key)
        ? hiddenSeries.filter((item) => item !== key)
        : [...hiddenSeries, key];
    }

    return () => {
      const s = ui().parts;
      const count = data.length;
      const values = data.flatMap((row) => visible.map((item) => seriesNumber(row, item.key) ?? 0));
      // 轴的最大值：给了用它，否则取 levels 格整齐步长的整数倍
      // 全是 0 时才取 1：0–0.3 的比率不该被撑到 1（多边形只占三成半径）
      const top = max ?? niceStep((Math.max(...values, 0) || 1) / levels) * levels;
      const ratioOf = (value: number) => Math.max(0, Math.min(value / top, 1));
      const ring = (ratio: number) =>
        grid === 'circle'
          ? null
          : data
              .map((_row, position) => polar(position, count, ratio))
              .map((p) => `${p.x},${p.y}`)
              .join(' ');

      const axes: RadarAxis<T>[] = data.map((row, position) => ({
        row,
        index: position,
        label: String(row[index] ?? ''),
      }));
      const plot =
        count < 3 ? null : (
          <svg
            {...chartNode<'svg'>(s.svg, s.svg.sx, propsSvg, {
              viewBox: `0 0 ${WIDTH} ${HEIGHT}`,
              'aria-hidden': 'true',
              onPointerleave: () => (active = null),
            })}
          >
            {Array.from({ length: levels }, (_, level) => {
              const ratio = (level + 1) / levels;
              // 圆和多边形用同一份部件属性：合并的是 class、sx、事件这些公共属性
              const attrs = (geometry: Record<string, unknown>) =>
                chartNode<'polygon'>(s.grid, s.grid.sx, propsGrid, geometry);
              return grid === 'circle' ? (
                <circle key={level} {...attrs({ cx: CX, cy: CY, r: RADIUS * ratio })} />
              ) : (
                <polygon key={level} {...attrs({ points: ring(ratio)! })} />
              );
            })}
            {axes.map((axis, position) => {
              const end = polar(position, count, 1);
              const label = polar(position, count, LABEL_RADIUS / RADIUS);
              const cos = Math.cos(label.angle);
              const a = active === position ? ui({ active: true }).parts : s;
              return (
                <g key={position}>
                  <line
                    {...chartNode<'line'>(a.spoke, a.spoke.sx, itemPart(propsSpoke, axis), {
                      x1: CX,
                      y1: CY,
                      x2: end.x,
                      y2: end.y,
                    })}
                  />
                  <text
                    {...chartNode<'text'>(a.label, a.label.sx, itemPart(propsLabel, axis), {
                      x: label.x,
                      y: label.y,
                      'text-anchor': Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end',
                      'dominant-baseline': 'middle',
                    })}
                  >
                    {axis.label}
                  </text>
                </g>
              );
            })}
            {Array.from({ length: levels }, (_, level) => (
              <text
                key={`tick-${level}`}
                {...chartNode<'text'>(s.tick, s.tick.sx, propsTick, {
                  x: CX + 3,
                  y: CY - (RADIUS * (level + 1)) / levels,
                  'dominant-baseline': 'middle',
                })}
              >
                {format.number((top * (level + 1)) / levels, valueFormat)}
              </text>
            ))}
            {visible.map((item) => {
              const points = data.map((row, position) =>
                polar(position, count, ratioOf(seriesNumber(row, item.key) ?? 0)),
              );
              const pointAt = (position: number): RadarPoint<T> => ({
                series: item,
                axis: axes[position]!,
                value: seriesValue(data[position]!, item.key),
              });
              return (
                <g key={item.key}>
                  <polygon
                    {...chartNode<'polygon'>(
                      s.area,
                      [s.area.sx, radarChartDynamicStyles.paint(item.color)],
                      itemPart(propsArea, item),
                      { points: points.map((p) => `${p.x},${p.y}`).join(' ') },
                    )}
                  />
                  {points.map((p, position) => (
                    <circle
                      key={position}
                      {...chartNode<'circle'>(
                        s.vertex,
                        [s.vertex.sx, radarChartDynamicStyles.paint(item.color)],
                        itemPart(propsVertex, pointAt(position)),
                        { cx: p.x, cy: p.y, r: active === position ? 4 : 2.5 },
                      )}
                    />
                  ))}
                  {active !== null && (
                    <text
                      {...chartNode<'text'>(
                        s.value,
                        [s.value.sx, chartSvgStyles.fill(item.color)],
                        itemPart(propsValue, pointAt(active)),
                        { x: points[active]!.x, y: points[active]!.y - 8, 'text-anchor': 'middle' },
                      )}
                    >
                      {format.number(seriesValue(data[active]!, item.key) ?? 0, valueFormat)}
                    </text>
                  )}
                </g>
              );
            })}
            {/* 悬停：每个维度一块扇区 */}
            {data.map((_row, position) => {
              const a = polar(position - 0.5, count, 1.2);
              const b = polar(position + 0.5, count, 1.2);
              return (
                <path
                  key={`sector-${position}`}
                  d={`M${CX} ${CY} L${a.x} ${a.y} L${b.x} ${b.y} Z`}
                  {...elementProps(s.sector)}
                  onPointerenter={() => (active = position)}
                />
              );
            })}
          </svg>
        );

      return (
        <ChartFrame
          {...rest}
          unit={unit}
          height={height}
          legend={(legend ?? resolved.length > 1) ? resolved : []}
          hiddenKeys={hiddenSeries}
          onLegendToggle={toggle}
          loading={loading}
          skeleton={<Skeleton shape="disc" sx={ui().parts.skeleton.sx} />}
          isEmpty={data.length === 0}
          empty={empty}
          table={{
            columns: [
              lang.chartCategory,
              ...resolved.map((item) => (unit ? `${item.label}（${unit}）` : item.label)),
            ],
            rows: data.map((row) => ({
              header: String(row[index] ?? ''),
              cells: resolved.map((item) => {
                const value = seriesValue(row, item.key);
                return value === undefined ? lang.emptyValue : format.number(value, valueFormat);
              }),
            })),
          }}
          plot={plot}
        />
      );
    };
  },
);
