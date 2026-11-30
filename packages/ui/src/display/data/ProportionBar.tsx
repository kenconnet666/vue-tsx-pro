/**
 * 比例条：一根横条按各部分的数量分段，下面是图例（色点、名称、数量），看一个总数由哪几块构成
 * （工单的三种状态、各状态的占比、存储空间）。部分之间互斥、加起来是总数时用它；要比较趋势用图表。
 *
 *   <ProportionBar
 *     aria-label="工单构成"
 *     segments={[
 *       { key: 'done', label: '已完成', value: 25, tone: 'success' },
 *       { key: 'blocked', label: '受阻', value: 4, tone: 'warning' },
 *       { key: 'open', label: '进行中', value: 35, tone: 'info' },
 *     ]}
 *     valueText={(segment) => `${segment.value} 项`}
 *   />
 *
 * 横条对读屏是一张图（role="img"），名称后面自动带上各段的数量；图例是普通文字。
 * 数量为 0 的段不画但留在图例里。颜色用 tone（状态色）或 color（任意 CSS 颜色，如图表色板）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { textPresetStyles } from '../../utils/style/typography';
import type { VNodeChild } from 'vue';
import { mergeAttrs, type PartProps } from '../../utils/props';
import type { StatusTone } from '../../utils/style/tone-styles';
import { StatusDot, statusDotToneStyles } from '../../base/StatusDot';
import { useComponent } from '../../config/components';

/** 比例条的一段 */
export interface ProportionSegment {
  /** 标识 */
  key: string;
  /** 名称 */
  label: string;
  /** 数量 */
  value: number;
  /** 色调；不写时按顺序取 accent、info、success、warning、danger、neutral */
  tone?: StatusTone;
  /** 任意 CSS 颜色；写了时不看 tone */
  color?: string;
}

/** ProportionBar 的选项：可以在 createUi / Provider 的 components.ProportionBar.defaults 里统一设置 */
export interface ProportionBarOptions {
  /**
   * 下面的图例
   * @default true
   */
  legend?: boolean;
  /**
   * 横条的粗细
   * @default 'md'
   */
  size?: 'sm' | 'md';
}

/** 未声明的属性落到外层 div 上 */
export interface ProportionBarProps extends PartProps<'div'>, ProportionBarOptions {
  /** 各段：按顺序从起始边排 */
  segments: readonly ProportionSegment[];
  /** 横条的名称（读屏）：后面自动带上各段的数量 */
  'aria-label': string;
  /** 图例里数量的写法，默认是数字 */
  valueText?: (segment: ProportionSegment) => VNodeChild;
  /** 图例每一项后面的补充（“待定价”） */
  legendExtra?: (segment: ProportionSegment) => VNodeChild;
  /** 横条的部件属性；角色与名称（各段的数量）由组件管理 */
  propsBar?: PartProps<'div', 'role' | 'aria-label'>;
  /** 横条里一段的部件属性，可以按段给 */
  propsSegment?:
    PartProps<'span'> | ((segment: ProportionSegment, index: number) => PartProps<'span'>);
  /** 图例（ul）的部件属性 */
  propsLegend?: PartProps<'ul'>;
  /** 图例一项的部件属性，可以按段给 */
  propsLegendItem?:
    PartProps<'li'> | ((segment: ProportionSegment, index: number) => PartProps<'li'>);
  /** 图例里数量的部件属性 */
  propsValue?: PartProps<'span'>;
}

const ORDER: readonly StatusTone[] = ['accent', 'info', 'success', 'warning', 'danger', 'neutral'];

/**
 * 比例条的配方：部件 root、bar（横条）、segment（一段）、legend（图例 ul）、legendItem、value（图例里的数量）。
 * 档位：横条粗细。每段的份额与颜色按段叠在后面
 */
export const proportionBarRecipe = css.recipe({
  name: 'ProportionBar',
  parts: ['root', 'bar', 'segment', 'legend', 'legendItem', 'value'],
  base: {
    root: { display: 'flex', flexDirection: 'column', gap: '_sm', minWidth: 0 },
    bar: { display: 'flex', gap: '_borderWidths.sm', borderRadius: '_full', overflow: 'hidden' },
    segment: {},
    legend: {
      display: 'flex',
      flexWrap: 'wrap',
      columnGap: '_lg',
      rowGap: '_xs',
      margin: 0,
      padding: 0,
      listStyle: 'none',
      fontSize: '_sm',
    },
    legendItem: { display: 'inline-flex', alignItems: 'center', gap: '_sm' },
    value: [textPresetStyles.figure],
  },
  variants: {
    size: { sm: { bar: { height: '0.5rem' } }, md: { bar: { height: '0.75rem' } } },
  },
});

/** 比例条的部件（createUi / Provider 的 components.ProportionBar.styles 按它定制） */
export type ProportionBarPart = (typeof proportionBarRecipe.parts)[number];

/** ProportionBar 的动态样式：段的份额、任意颜色 */
const proportionBarDynamicStyles = css.create({
  share: (value: number) => ({ flexGrow: value, flexBasis: 0 }),
  color: (color: string) => ({ backgroundColor: color }),
});

/** 比例条 */
export const ProportionBar = _component(
  ({
    segments,
    valueText = (segment) => String(segment.value),
    legend,
    size,
    legendExtra,
    'aria-label': label,
    propsBar,
    propsSegment,
    propsLegend,
    propsLegendItem,
    propsValue,
    ...rest
  }: ProportionBarProps) => {
    const ui = useComponent(proportionBarRecipe, () => ({ legend, size }), {
      legend: true,
      size: 'md',
    });
    const toneOf = (segment: ProportionSegment, index: number) =>
      segment.tone ?? ORDER[index % ORDER.length]!;
    return () => {
      const { options, parts: s } = ui();
      return (
        <div {...mergeAttrs<'div'>(s.root, rest)}>
          <div
            {...mergeAttrs<'div'>(s.bar, propsBar, {
              role: 'img',
              'aria-label': `${label}：${segments
                .map((segment) => `${segment.label} ${segment.value}`)
                .join('，')}`,
            })}
          >
            {segments.map(
              (segment, index) =>
                segment.value > 0 && (
                  <span
                    key={segment.key}
                    {...mergeAttrs<'span'>(
                      {
                        ...s.segment,
                        sx: [
                          s.segment.sx,
                          proportionBarDynamicStyles.share(segment.value),
                          segment.color
                            ? proportionBarDynamicStyles.color(segment.color)
                            : statusDotToneStyles[toneOf(segment, index)],
                        ],
                      },
                      typeof propsSegment === 'function'
                        ? propsSegment(segment, index)
                        : propsSegment,
                    )}
                  />
                ),
            )}
          </div>
          {options.legend && (
            <ul {...mergeAttrs<'ul'>(s.legend, propsLegend)}>
              {segments.map((segment, index) => (
                <li
                  key={segment.key}
                  {...mergeAttrs<'li'>(
                    s.legendItem,
                    typeof propsLegendItem === 'function'
                      ? propsLegendItem(segment, index)
                      : propsLegendItem,
                  )}
                >
                  <StatusDot size="md" tone={toneOf(segment, index)} color={segment.color} />
                  <span>{segment.label}</span>
                  <span {...mergeAttrs<'span'>(s.value, propsValue)}>{valueText(segment)}</span>
                  {legendExtra?.(segment)}
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    };
  },
);
