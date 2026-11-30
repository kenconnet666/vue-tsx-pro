/**
 * 字数计数（span）：TextField、Textarea 的 showCount 用它，也可以单独放在 Field 里。
 * 显示“12 / 100”，超出上限时用危险色；读屏念完整的句子（语言包的 characterCount），由输入框经 aria-describedby 关联。
 *
 *   <CharacterCount id={countId} count={bio.length} max={200} />
 *
 * 部件见 characterCountRecipe（createUi / Provider 的 components.CharacterCount 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { VisuallyHidden, type VisuallyHiddenProps } from '../../base/VisuallyHidden';
import { useLang } from '../../config/context';
import { mergeAttrs, mergePartProps, type PartProps } from '../../utils/props';
import { useComponent } from '../../config/components';

/** 未声明的属性落到 span 上；id 给输入框的 aria-describedby 关联 */
export interface CharacterCountProps extends PartProps<'span'> {
  /** 已输入的字符数 */
  count: number;
  /** 上限；不给时只显示字数 */
  max?: number;
  /** 看得见的字数（“12 / 100”，对读屏隐藏）的部件属性 */
  propsValue?: PartProps<'span', 'aria-hidden'>;
  /** 给读屏的完整句子的部件属性 */
  propsLabel?: Partial<VisuallyHiddenProps>;
}

/** 字数计数的配方：部件 root（span）、value（看得见的字数）；档位 over（超出上限） */
export const characterCountRecipe = css.recipe({
  name: 'CharacterCount',
  parts: ['root', 'value'],
  base: {
    root: {
      flexShrink: 0,
      fontSize: '_sm',
      color: '_textMuted',
      fontVariantNumeric: 'tabular-nums',
      whiteSpace: 'nowrap',
    },
    value: {},
  },
  variants: { over: { true: { root: { color: '_dangerText' } }, false: {} } },
});

/** 字数计数的部件（createUi / Provider 的 components.CharacterCount.styles 按它定制） */
export type CharacterCountPart = (typeof characterCountRecipe.parts)[number];

/** 字数计数：超出上限时用危险色 */
export const CharacterCount = _component(
  ({ count, max, propsValue, propsLabel, ...rest }: CharacterCountProps) => {
    const lang = useLang();
    const ui = useComponent(characterCountRecipe, () => ({}));
    return () => {
      const over = max != null && count > max;
      const s = ui({ over }).parts;
      return (
        <span {...mergeAttrs<'span'>(s.root, rest)} data-over={over || undefined}>
          <span {...mergeAttrs<'span'>(s.value, propsValue, { 'aria-hidden': true })}>
            {max == null ? count : `${count} / ${max}`}
          </span>
          <VisuallyHidden {...mergePartProps<VisuallyHiddenProps>({}, propsLabel)}>
            {lang.characterCount(count, max)}
          </VisuallyHidden>
        </span>
      );
    };
  },
);
