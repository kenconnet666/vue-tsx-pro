/**
 * 直方图：一组数值分成等宽的几档，每档一根柱子，高度是落在这一档里的个数，看数值怎么分布（订单金额、交付天数、响应时间）。
 *
 *   <HistogramChart aria-label="订单金额的分布" values={orders.map((order) => order.amount)} unit="单" />
 *   <HistogramChart values={days} bins={8} valueFormat={{ maximumFractionDigits: 0 }} />
 *
 * 档数默认按 Sturges 规则（⌈log₂ n⌉ + 1），档宽取“好看”的步长（1、2、2.5、5 乘 10 的幂），binWidth 可以直接指定；
 * 每档含下界、不含上界，最后一档两头都含。类目是“下界–上界”，坐标轴、提示框、读屏的数据表同 BarChart（它就是一张柱状图）。
 * 部件、颜色、图例这些都跟着 BarChart（components.XYChart、components.Chart）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { useLang } from '../config/context';
import { useFormat, type NumericFormat } from '../config/lang/format';
import { toNumber, type NumericValue } from '../utils/data/numeric';
import { BarChart, type BarChartProps } from './BarChart';
import { niceStep } from './scale';
import type { ChartColor } from './series';

/** 一档：区间与落在里面的个数 */
export interface HistogramBin {
  /** 类目轴上写的“下界–上界” */
  label: string;
  /** 下界（含） */
  from: number;
  /** 上界（不含；最后一档含） */
  to: number;
  /** 落在这一档里的个数 */
  count: number;
}

/** 未声明的属性落到外层 div（role="figure"）上；aria-label 是图表的名称 */
export interface HistogramChartProps extends Omit<
  BarChartProps<HistogramBin>,
  'data' | 'index' | 'series' | 'stacked' | 'valueFormat' | 'categoryFormat'
> {
  /** 要看分布的一组数值；空值（null、undefined、NaN）不算 */
  values: readonly (NumericValue | null | undefined)[];
  /** 分成大约几档；不写时按 Sturges 规则 */
  bins?: number;
  /** 档宽：给了就按它分，不管 bins */
  binWidth?: number;
  /** 区间两端数值的格式（类目轴上的“下界–上界”） */
  valueFormat?: NumericFormat;
  /** 柱子的名字：提示框、读屏的数据表里写的，默认是“个数” */
  label?: string;
  /** 柱子的颜色，默认色板的第一个 */
  color?: ChartColor;
}

/** 把数值分档：档宽取好看的步长，起点对齐到档宽的整数倍 @internal */
export function histogramBins(
  values: readonly number[],
  { bins, binWidth }: { bins?: number; binWidth?: number } = {},
): Omit<HistogramBin, 'label'>[] {
  if (!values.length) return [];
  const low = Math.min(...values);
  const high = Math.max(...values);
  const count = bins ?? Math.ceil(Math.log2(values.length)) + 1;
  const width = binWidth && binWidth > 0 ? binWidth : niceStep((high - low || 1) / count);
  const start = Math.floor(low / width) * width;
  // 最大值正好落在档的边界上时归最后一档，不多出一个空档（减去一点浮点误差）
  const total = Math.max(1, Math.ceil((high - start) / width - 1e-9));
  const result = Array.from({ length: total }, (_, index) => ({
    from: start + index * width,
    to: start + (index + 1) * width,
    count: 0,
  }));
  for (const value of values) {
    const index = Math.min(Math.floor((value - start) / width), total - 1);
    result[index]!.count++;
  }
  return result;
}

/** 直方图：一组数值的分布 */
export const HistogramChart = _component(
  ({ values, bins, binWidth, valueFormat, label, color, ...rest }: HistogramChartProps) => {
    const lang = useLang();
    const format = useFormat();
    const rows = _derived.by((): HistogramBin[] => {
      const numbers = values.flatMap((value) => {
        if (value == null) return [];
        const number = toNumber(value);
        return Number.isFinite(number) ? [number] : [];
      });
      return histogramBins(numbers, { bins, binWidth }).map((bin) => ({
        ...bin,
        label: `${format.number(bin.from, valueFormat)}–${format.number(bin.to, valueFormat)}`,
      }));
    });
    return () => (
      <BarChart
        {...rest}
        data={rows}
        index="label"
        series={[{ key: 'count', label: label ?? lang.chartCount, color }]}
        legend={rest.legend ?? false}
      />
    );
  },
);
