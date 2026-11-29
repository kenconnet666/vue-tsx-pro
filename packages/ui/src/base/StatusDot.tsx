/**
 * 状态色点：一个小圆点标出状态或类别（未读、新到、退回、图例），比 Badge 更轻。
 *
 *   <StatusDot tone="danger" />                        装饰：对读屏隐藏，含义写在旁边的文字里
 *   <StatusDot tone="accent" label="未读" />            点本身就是信息：读屏念 label
 *
 * 色调与 Badge 同名（neutral 是次要文字色）；color 给任意 CSS 颜色（图表的系列色）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { useComponent } from '../config/components';
import { mergeAttrs, type PartProps } from '../utils/props';
import type { StatusTone } from '../utils/style/tone-styles';

/** 色点的大小 */
export interface StatusDotSizes {
  /** 0.5rem（默认）：列表、通知 */
  sm: unknown;
  /** 0.625rem：图例 */
  md: unknown;
}

/** StatusDot 的外观选项：可以在 createUi / Provider 的 components.StatusDot.defaults 里统一设置 */
export interface StatusDotOptions {
  /**
   * 色调
   * @default 'accent'
   */
  tone?: StatusTone;
  /**
   * 大小
   * @default 'sm'
   */
  size?: keyof StatusDotSizes;
}

/** 未声明的属性落到 span 上 */
export interface StatusDotProps
  extends PartProps<'span', 'role' | 'aria-hidden'>, StatusDotOptions {
  /** 任意 CSS 颜色；写了时不看 tone */
  color?: string;
  /** 读屏念的含义；不写时色点只是装饰（aria-hidden） */
  label?: string;
}

/** 各色调的底色：色点配方的档位与 statusDotToneStyles 都从这一份来 */
const toneFills = {
  neutral: { backgroundColor: '_textMuted' },
  accent: { backgroundColor: '_accent' },
  info: { backgroundColor: '_info' },
  success: { backgroundColor: '_success' },
  warning: { backgroundColor: '_warning' },
  danger: { backgroundColor: '_danger' },
} as const satisfies Record<StatusTone, object>;

/** 同色的底色（别的组件画同色的块：比例条的分段；不进入口） @internal */
export const statusDotToneStyles = css.create(toneFills);

/**
 * 色点的配方：部件 root；大小、色调是档位。createUi / Provider 的 components.StatusDot 能改默认值、
 * 追加样式、改某个色调的颜色（variants.tone）
 */
export const statusDotRecipe = css.recipe({
  name: 'StatusDot',
  parts: ['root'],
  base: { root: { display: 'inline-block', flexShrink: 0, borderRadius: '_full' } },
  variants: {
    size: {
      sm: { root: { width: '0.5rem', height: '0.5rem' } },
      md: { root: { width: '0.625rem', height: '0.625rem' } },
    },
    tone: {
      neutral: { root: toneFills.neutral },
      accent: { root: toneFills.accent },
      info: { root: toneFills.info },
      success: { root: toneFills.success },
      warning: { root: toneFills.warning },
      danger: { root: toneFills.danger },
    },
  },
});

/** 色点的部件（createUi / Provider 的 components.StatusDot.styles 按它定制） */
export type StatusDotPart = (typeof statusDotRecipe.parts)[number];

/** StatusDot 的动态样式：任意颜色 */
const statusDotDynamicStyles = css.create({
  color: (color: string) => ({ backgroundColor: color }),
});

/** 状态色点 */
export const StatusDot = _component(({ tone, color, size, label, ...rest }: StatusDotProps) => {
  const ui = useComponent(statusDotRecipe, () => ({ tone, size }), { tone: 'accent', size: 'sm' });
  return () => {
    const { options, parts: s } = ui();
    return (
      <span
        {...mergeAttrs<'span'>(
          // 任意颜色排在配方之后：盖过色调的底色
          { ...s.root, sx: [s.root.sx, color ? statusDotDynamicStyles.color(color) : null] },
          rest,
          label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true },
        )}
        data-tone={color ? undefined : options.tone}
      />
    );
  };
});
