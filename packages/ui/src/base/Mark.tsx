/**
 * 高亮标记（mark）：搜索命中、正文里要强调的词。底色取主题的 highlight，文字颜色不变。
 *
 *   <Mark>vue-tsx-pro</Mark> 的组件
 *
 * 部件见 markRecipe（createUi / Provider 的 components.Mark 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useComponent } from '../config/components';
import { mergeAttrs, type PartProps } from '../utils/props';

/** 未声明的属性落到 mark 上 */
export interface MarkProps extends PartProps<'mark'> {
  children?: VNodeChild;
}

/** 高亮标记的配方：部件 root（mark） */
export const markRecipe = css.recipe({
  name: 'Mark',
  parts: ['root'],
  base: {
    root: {
      paddingInline: '0.15em',
      borderRadius: '_xs',
      backgroundColor: '_highlight',
      color: 'inherit',
    },
  },
});

/** 高亮标记的部件（createUi / Provider 的 components.Mark.styles 按它定制） */
export type MarkPart = (typeof markRecipe.parts)[number];

/** 高亮标记（mark） */
export const Mark = _component(({ children, ...rest }: MarkProps) => {
  const ui = useComponent(markRecipe, () => ({}));
  return () => <mark {...mergeAttrs<'mark'>(ui().parts.root, rest)}>{children}</mark>;
});
