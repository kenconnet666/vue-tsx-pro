/**
 * 引用（blockquote）：起始边一条竖线，次要文字色。提示、警告用 Alert，不用引用。
 *
 *   <Blockquote cite="https://…">…</Blockquote>
 *   <Blockquote source="《设计心理学》，唐纳德·诺曼">好的设计让人看得出该怎么用。</Blockquote>
 *
 * source 是给人看的出处（引用下面一行，前面带破折号，里面是 cite 元素）；cite 属性是给机器读的来源地址。
 * 部件见 blockquoteRecipe（createUi / Provider 的 components.Blockquote 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useComponent } from '../config/components';
import { hasContent, mergeAttrs, type PartProps } from '../utils/props';

/** 未声明的属性落到 blockquote 上 */
export interface BlockquoteProps extends PartProps<'blockquote'> {
  /** 出处：作者、书名、来源的名字，显示在引用下面一行；要链接时自己放 Link */
  source?: VNodeChild;
  /** 出处那一行（footer）的部件属性 */
  propsSource?: PartProps<'footer'>;
  /** 出处的名字（cite）的部件属性 */
  propsCite?: PartProps<'cite'>;
  children?: VNodeChild;
}

/** 引用的配方：部件 root（blockquote）、source（出处那一行 footer）、cite（出处的名字） */
export const blockquoteRecipe = css.recipe({
  name: 'Blockquote',
  parts: ['root', 'source', 'cite'],
  base: {
    root: {
      margin: 0,
      paddingBlock: '_xs',
      paddingInlineStart: '_lg',
      borderInlineStartWidth: '_md',
      borderInlineStartStyle: 'solid',
      borderInlineStartColor: '_borderStrong',
      color: '_textMuted',
    },
    // 出处：小一号，和引用隔开一点；书名、作者不用斜体（浏览器给 cite 的默认样式，中文里没有这个习惯）
    source: { display: 'block', marginBlockStart: '_xs', fontSize: '_sm' },
    cite: { fontStyle: 'normal' },
  },
});

/** 引用的部件（createUi / Provider 的 components.Blockquote.styles 按它定制） */
export type BlockquotePart = (typeof blockquoteRecipe.parts)[number];

/** 引用（blockquote）：可以带出处 */
export const Blockquote = _component(
  ({ source, propsSource, propsCite, children, ...rest }: BlockquoteProps) => {
    const ui = useComponent(blockquoteRecipe, () => ({}));
    return () => {
      const s = ui().parts;
      return (
        <blockquote {...mergeAttrs<'blockquote'>(s.root, rest)}>
          {children}
          {hasContent(source) && (
            <footer {...mergeAttrs<'footer'>(s.source, propsSource)}>
              {'— '}
              <cite {...mergeAttrs<'cite'>(s.cite, propsCite)}>{source}</cite>
            </footer>
          )}
        </blockquote>
      );
    };
  },
);
