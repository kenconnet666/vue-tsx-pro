/**
 * 按键：键盘快捷键的说明。组合键写成几个 Kbd：
 *
 *   <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>
 *
 * 部件见 kbdRecipe（createUi / Provider 的 components.Kbd 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useComponent } from '../config/components';
import { mergeAttrs, type PartProps } from '../utils/props';
import { relativeFontSizes } from '../utils/style/typography';

/** 未声明的属性落到 kbd 上 */
export interface KbdProps extends PartProps<'kbd'> {
  children?: VNodeChild;
}

/** 按键的配方：部件 root（kbd） */
export const kbdRecipe = css.recipe({
  name: 'Kbd',
  parts: ['root'],
  base: {
    root: {
      display: 'inline-block',
      // 单个字母的键也接近方形
      minWidth: '1.6em',
      paddingInline: '_xs',
      borderWidth: '_xs',
      borderBottomWidth: '_sm',
      borderStyle: 'solid',
      borderColor: '_border',
      borderRadius: '_sm',
      backgroundColor: '_surface',
      color: '_text',
      fontFamily: '_mono',
      // 相对周围文字略小：是比例不是字号档位
      fontSize: relativeFontSizes.xs,
      lineHeight: '_snug',
      textAlign: 'center',
      whiteSpace: 'nowrap',
    },
  },
});

/** 按键的部件（createUi / Provider 的 components.Kbd.styles 按它定制） */
export type KbdPart = (typeof kbdRecipe.parts)[number];

/** 按键（kbd）：快捷键说明，组合键写成几个 Kbd */
export const Kbd = _component(({ children, ...rest }: KbdProps) => {
  const ui = useComponent(kbdRecipe, () => ({}));
  return () => <kbd {...mergeAttrs<'kbd'>(ui().parts.root, rest)}>{children}</kbd>;
});
