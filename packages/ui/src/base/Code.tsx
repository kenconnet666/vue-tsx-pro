/**
 * 行内代码：等宽字体、浅底。多行代码用 CodeBlock。
 *
 *   运行 <Code>pnpm install</Code> 安装依赖
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useComponent } from '../config/components';
import { mergeAttrs, type PartProps } from '../utils/props';

/** 未声明的属性落到 code 上 */
export interface CodeProps extends PartProps<'code'> {
  children?: VNodeChild;
}

/**
 * 行内代码的配方：部件 root。createUi / Provider 的 components.Code.styles 统一改样子
 *（文档站里的类型、表格里的属性名都是它）
 */
export const codeRecipe = css.recipe({
  name: 'Code',
  parts: ['root'],
  base: {
    root: {
      paddingInline: '_xs',
      borderRadius: '_sm',
      backgroundColor: '_fill',
      color: '_text',
      fontFamily: '_mono',
      // 代码字体的连字（=> 显示成 ⇒）会让照着抄的人看错，一律关掉
      fontVariantLigatures: 'none',
      // 相对周围文字略小：等宽字体的字面显得大；是比例不是字号档位
      fontSize: '0.9em',
      // 长命令、长路径放不下时可以在任意位置换行，不撑破容器。不用 anywhere：它会算进最小宽度，
      // 表格列被压得很窄、代码逐字断开，而不是让表格横向滚动
      overflowWrap: 'break-word',
    },
  },
});

/** 行内代码的部件（createUi / Provider 的 components.Code.styles 按它定制） */
export type CodePart = (typeof codeRecipe.parts)[number];

/** 行内代码（code）：命令、文件名、标识符；等宽字体，长内容可在任意位置换行 */
export const Code = _component(({ children, ...rest }: CodeProps) => {
  const ui = useComponent(codeRecipe, () => ({}));
  return () => <code {...mergeAttrs<'code'>(ui().parts.root, rest)}>{children}</code>;
});
