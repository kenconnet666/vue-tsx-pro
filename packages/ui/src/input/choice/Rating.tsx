/**
 * 评分：几颗星（或别的图标）里选一个分数，供应商评价、满意度、优先级。可以半星，可以只读显示。
 *
 *   <Field label="交付质量"><Rating _value={score} /></Field>
 *   <Rating value={4.5} readonly />                         只读：一个 role="img"，读“4.5 星，满分 5 星”
 *   <Rating _value={score} allowHalf count={10} icon={Heart} tone="danger" />
 *
 * 可编辑时是单选组（role="radiogroup"）：每颗星是一个原生 radio（视觉上隐藏），方向键、表单提交、读屏都是原生的；
 * 名称是“3 星”这样的文字（lang.ratingStar）。指针悬停时预览将要选的分数；再点一次已选的分数清空（clearable，默认开）。
 * 半星：每颗星左右各一半，各是一个 radio。部件见 ratingRecipe（createUi / Provider 的 components.Rating 按它定制）。
 */
import { Star } from '@lucide/icons';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { SxStyles } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { useId } from 'vue';
import { Icon, type IconData } from '../../base/Icon';
import { visuallyHiddenStyles } from '../../base/VisuallyHidden';
import { useComponent } from '../../config/components';
import { useLang } from '../../config/context';
import { useFieldControl } from '../../form/Field';
import { defaultLabelledBy, mergeAttrs, type PartProps } from '../../utils/props';
import { focusRingStyles, variantOf } from '../../utils/style/styles';
import { fontSizeStyles, type TextSize } from '../../utils/style/typography';
import type { StatusTone } from '../../utils/style/tone-styles';
import { t } from '../../config/theme/tokens';

/** 角色与不可用的标记由组件管理 */
export type RatingManaged = 'role' | 'aria-disabled';

/** Rating 的外观与行为选项：可以在 createUi / Provider 的 components.Rating.defaults 里统一设置 */
export interface RatingOptions {
  /**
   * 一共几颗星
   * @default 5
   */
  count?: number;
  /**
   * 可以选半颗
   * @default false
   */
  allowHalf?: boolean;
  /**
   * 再点一次已选的分数时清空
   * @default true
   */
  clearable?: boolean;
  /** 图标，默认星星 */
  icon?: IconData;
  /**
   * 选中的颜色
   * @default 'warning'
   */
  tone?: StatusTone;
  /** 字号档位：图标随之缩放 */
  size?: TextSize;
}

/** 未声明的属性落到外层 div 上；名称写 aria-label，或放在 Field 里 */
export interface RatingProps extends PartProps<'div', RatingManaged>, RatingOptions {
  /** 分数：父级写 _value={score}；没有评分时是 null */
  _value?: number | null;
  /** 只读：只显示分数（一个 role="img"） */
  readonly?: boolean;
  /** 不可用（不写时取 Field 的） */
  disabled?: boolean;
  /** 表单提交时的 name */
  name?: string;
  /** 每颗星的部件属性 */
  propsStar?: PartProps<'span'>;
  /** 半颗星时裁出亮的那一部分的部件属性 */
  propsClip?: PartProps<'span'>;
}

// 选中的颜色用各色调的实色（金黄的星、红色的心）：实心与空心靠形状区分，不只靠颜色；Windows 高对比下用系统高亮色
/** Rating 的颜色：neutral、accent、info、success、warning、danger */
const ratingToneStyles = css.create({
  neutral: { color: { default: '_textMuted', _forcedColors: 'Highlight' } },
  accent: { color: { default: '_accent', _forcedColors: 'Highlight' } },
  info: { color: { default: '_info', _forcedColors: 'Highlight' } },
  success: { color: { default: '_success', _forcedColors: 'Highlight' } },
  warning: { color: { default: '_warning', _forcedColors: 'Highlight' } },
  danger: { color: { default: '_danger', _forcedColors: 'Highlight' } },
});

/**
 * 评分的配方：部件 root、star（每颗星）、icon（空心的底）、clip（填色那层的裁切框）、fill（填色的图标）。
 * 档位是色调（填色）、字号、只读、不可用；createUi / Provider 的 components.Rating 能改默认值、追加样式、
 * 改某个色调的颜色（variants.tone）
 */
export const ratingRecipe = css.recipe({
  name: 'Rating',
  parts: ['root', 'star', 'icon', 'clip', 'fill'],
  base: {
    root: { display: 'inline-flex', alignItems: 'center', gap: '0.15em', lineHeight: 1 },
    // 每颗星：空心图标打底，填色的那层按比例裁出；radio 盖满（半星时左右各一半）
    star: {
      position: 'relative',
      display: 'inline-grid',
      width: '1.35em',
      height: '1.35em',
      borderRadius: '_sm',
      cursor: 'pointer',
      transition: `scale ${t.durations.sm} ${t.easings.standard}`,
      scale: { default: null, _hover: '1.12' },
    },
    icon: { gridArea: '1 / 1', width: '100%', height: '100%', color: '_borderStrong' },
    clip: { gridArea: '1 / 1', overflow: 'hidden', pointerEvents: 'none' },
    // 裁出来的那层按整颗星的大小画，不随裁出的宽度缩小；currentColor 填满图标
    fill: {
      display: 'block',
      width: '1.35em',
      height: '1.35em',
      maxWidth: 'none',
      fill: 'currentColor',
    },
  },
  variants: {
    tone: variantOf(ratingToneStyles, 'fill'),
    size: variantOf(fontSizeStyles, 'root'),
    readonly: { true: { star: { cursor: 'default', scale: null } } },
    disabled: { true: { root: { opacity: '_disabled', cursor: 'not-allowed' } } },
  },
});

/** 评分的部件（createUi / Provider 的 components.Rating.styles 按它定制） */
export type RatingPart = (typeof ratingRecipe.parts)[number];

/** 点击区域：整颗；半星时起始边一半、结束边一半 */
const ratingHitStyles = css.create({
  whole: { position: 'absolute', inset: 0 },
  startHalf: { position: 'absolute', insetBlock: 0, insetInlineStart: 0, width: '50%' },
  endHalf: { position: 'absolute', insetBlock: 0, insetInlineEnd: 0, width: '50%' },
});

/** 填色那层的宽度 */
const ratingClipStyles = css.create({
  width: (percent: string) => ({ width: percent }),
});

/** 评分：一排可以点的星 */
export const Rating = _component(
  ({
    _value: value = _bindable<number | null>(null),
    count,
    allowHalf,
    clearable,
    icon,
    tone,
    size,
    readonly,
    disabled,
    name,
    id,
    propsStar,
    propsClip,
    // 使用方的名称不原样落到元素上：只读时后面接上分数，没写时用 Field 的标签
    'aria-label': ownLabel,
    'aria-labelledby': ownLabelledBy,
    ...rest
  }: RatingProps) => {
    const lang = useLang();
    const generatedName = useId();
    const summaryId = useId();
    const control = useFieldControl(() => ({ id, disabled, readonly }));
    const ui = useComponent(
      ratingRecipe,
      () => ({ count, allowHalf, clearable, icon, tone, size }),
      { count: 5, allowHalf: false, clearable: true, icon: Star, tone: 'warning' },
    );
    // 指针悬停时预览的分数
    let hover = _state<number | null>(null);

    /** 第 index 颗星（从 1 开始）填了多少：0、50、100 */
    const filled = (shown: number | null, index: number) =>
      shown == null ? 0 : shown >= index ? 100 : shown >= index - 0.5 ? 50 : 0;

    return () => {
      const state = control();
      const { options, parts: s } = ui({ readonly: state.readonly, disabled: state.disabled });
      const stars = Array.from({ length: options.count }, (_, index) => index + 1);

      const starIcon = (percent: number) => [
        <Icon {...s.icon} icon={options.icon} />,
        percent > 0 && (
          <span
            {...mergeAttrs<'span'>(
              { ...s.clip, sx: [s.clip.sx, ratingClipStyles.width(`${percent}%`)] },
              propsClip,
            )}
          >
            <Icon {...s.fill} icon={options.icon} />
          </span>
        ),
      ];

      const own = { 'aria-label': ownLabel, 'aria-labelledby': ownLabelledBy };
      if (state.readonly) {
        // 只读时是一张图，名称里要有分数：使用方的名称（aria-label，或 Field 的标签、aria-labelledby）后面接上“4.5 星，满分 5 星”
        const summary = lang.ratingSummary(value, options.count);
        const labelledBy = defaultLabelledBy(own, state.labelledBy);
        return (
          <div
            {...mergeAttrs<'div'>(s.root, rest, {
              id: state.id,
              role: 'img',
              'aria-label': labelledBy ? null : ownLabel ? `${ownLabel} ${summary}` : summary,
              'aria-labelledby': labelledBy ? `${labelledBy} ${summaryId}` : null,
            })}
          >
            {labelledBy && (
              <span id={summaryId} {...css.attrs(visuallyHiddenStyles.hidden)}>
                {summary}
              </span>
            )}
            {stars.map((index) => (
              <span key={index} aria-hidden="true" {...mergeAttrs<'span'>(s.star, propsStar)}>
                {starIcon(filled(value, index))}
              </span>
            ))}
          </div>
        );
      }

      function pick(next: number) {
        value = options.clearable && value === next ? null : next;
        hover = null;
      }

      const shown = hover ?? value;
      const radio = (score: number, sx: SxStyles) => (
        <label {...css.attrs(sx)} onPointerenter={() => !state.disabled && (hover = score)}>
          <input
            type="radio"
            name={name ?? generatedName}
            value={String(score)}
            checked={value === score}
            disabled={state.disabled}
            aria-label={lang.ratingStar(score)}
            onClick={() => pick(score)}
            {...css.attrs(visuallyHiddenStyles.hidden)}
          />
        </label>
      );
      return (
        <div
          {...mergeAttrs<'div'>(
            {
              ...s.root,
              'aria-label': ownLabel,
              'aria-labelledby': defaultLabelledBy(own, state.labelledBy),
            },
            rest,
            {
              id: state.id,
              role: 'radiogroup',
              'aria-describedby': state.describedBy,
              'aria-disabled': state.disabled || undefined,
              onPointerleave: () => (hover = null),
            },
          )}
        >
          {stars.map((index) => (
            <span
              key={index}
              {...mergeAttrs<'span'>(
                { ...s.star, sx: [s.star.sx, focusRingStyles.within] },
                propsStar,
              )}
              data-state={
                filled(value, index) === 100 ? 'full' : filled(value, index) ? 'half' : 'empty'
              }
            >
              {starIcon(filled(shown, index))}
              {options.allowHalf && radio(index - 0.5, ratingHitStyles.startHalf)}
              {radio(index, options.allowHalf ? ratingHitStyles.endHalf : ratingHitStyles.whole)}
            </span>
          ))}
        </div>
      );
    };
  },
);
