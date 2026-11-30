/**
 * 按数值深浅着色（MapChart 的区域、HeatmapChart 与 CalendarHeatmap 的格子）：基色按比例混进底色，
 * 再配一条“低 → 高”的色带图例。基色是主题的颜色变量，换主题不用重算。
 *
 *   const color = sequentialColor(resolveColor('accent', 0), (value - low) / (high - low));
 *   <ChartColorScale low="0" high="1,200" stops={[sequentialColor(base, 0), sequentialColor(base, 1)]} parts={parts} />
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import type { VNodeChild } from 'vue';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { elementProps, mergeAttrs, type PartProps } from '../utils/props';
import type { PartLayer } from '../config/styles';

/** 混色：基色占 percent，其余透明（落在底色上） @internal */
export const tint = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${Math.round(percent)}%, transparent)`;

/**
 * 比例 → 颜色：0 是最浅的一档（基色 12%，在底色上还看得出），1 是基色本身；
 * bins 时按档取（分级着色，相邻两档差别明显） @internal
 */
export function sequentialColor(base: string, ratio: number, bins?: number): string {
  let clamped = Math.min(Math.max(Number.isFinite(ratio) ? ratio : 0, 0), 1);
  if (bins && bins > 1) clamped = Math.min(Math.floor(clamped * bins), bins - 1) / (bins - 1);
  return tint(base, 12 + clamped * 88);
}

/** 色带图例用到的部件层：外层、色带（各图表的配方里各自给） @internal */
export interface ChartColorScaleParts {
  /** 色带图例的外层（两端的数值与色带） */
  scale: PartLayer;
  /** 色带本身 */
  scaleRamp: PartLayer;
}

/** 色带的渐变 */
const colorScaleStyles = css.create({
  ramp: (gradient: string) => ({ backgroundImage: gradient }),
});

/** ChartColorScale 的属性 @internal */
export interface ChartColorScaleProps {
  /** 低的一头写的数 */
  low: VNodeChild;
  /** 高的一头写的数 */
  high: VNodeChild;
  /** 色带从低到高的几个颜色 */
  stops: readonly string[];
  /** 各图表配方里的色带部件 */
  parts: ChartColorScaleParts;
  /** 使用方给外层的部件属性 */
  propsScale?: PartProps<'div', 'aria-hidden'>;
}

/** 一条“低 → 高”的色带：两头写数值；对读屏隐藏（数值在数据表里） @internal */
export const ChartColorScale = _component(
  ({ low, high, stops, parts, propsScale }: ChartColorScaleProps) =>
    () => (
      <div {...mergeAttrs<'div'>(parts.scale, propsScale, { 'aria-hidden': 'true' })}>
        <span>{low}</span>
        <span
          {...elementProps({
            ...parts.scaleRamp,
            sx: [
              parts.scaleRamp.sx,
              colorScaleStyles.ramp(`linear-gradient(to right, ${stops.join(', ')})`),
            ],
          })}
        />
        <span>{high}</span>
      </div>
    ),
);
