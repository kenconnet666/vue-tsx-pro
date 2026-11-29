/**
 * 带说明的插图（figure + figcaption）：图片、图表、代码、表格下面（或上面）配一行说明，读屏把说明当作这块内容的名称。
 *
 *   <Figure caption="图 1：近 12 个月的采购额">
 *     <Image src={chart} alt="…" />
 *   </Figure>
 *   <Figure caption="表 2：各供应商的交付周期" captionSide="top">
 *     <Table>…</Table>
 *   </Figure>
 *
 * 说明默认在下面、次要色、小一号；表格的说明习惯放上面（captionSide="top"）。内容与说明都跟着 align 对齐。
 * 部件见 figureRecipe（createUi / Provider 的 components.Figure 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useComponent } from '../../config/components';
import { hasContent, mergeAttrs, type PartProps } from '../../utils/props';

/** 说明放在内容的哪一边 */
export interface FigureCaptionSides {
  /** 下面（默认）：图片、图表 */
  bottom: unknown;
  /** 上面：表格 */
  top: unknown;
}

/** 内容与说明的对齐 */
export interface FigureAligns {
  /** 靠起始边（默认） */
  start: unknown;
  /** 居中 */
  center: unknown;
  /** 靠结束边 */
  end: unknown;
}

/** Figure 的选项：可以在 createUi / Provider 的 components.Figure.defaults 里统一设置 */
export interface FigureOptions {
  /**
   * 说明在内容的上面还是下面
   * @default 'bottom'
   */
  captionSide?: keyof FigureCaptionSides;
  /**
   * 内容与说明的对齐
   * @default 'start'
   */
  align?: keyof FigureAligns;
}

/** 未声明的属性落到 figure 上 */
export interface FigureProps extends PartProps<'figure'>, FigureOptions {
  /** 说明文字；没有时就是一个没有外边距的 figure */
  caption?: VNodeChild;
  /** 说明（figcaption）的部件属性 */
  propsCaption?: PartProps<'figcaption'>;
  /** 插图：图片、图表、代码、表格 */
  children?: VNodeChild;
}

/** 插图的配方：部件 root（figure）、caption（figcaption）；档位：说明在哪一边、对齐 */
export const figureRecipe = css.recipe({
  name: 'Figure',
  parts: ['root', 'caption'],
  base: {
    // 去掉浏览器给 figure 的外边距（间距交给布局）；minWidth: 0 让里面的宽内容（表格、代码）自己滚动
    root: { display: 'flex', flexDirection: 'column', gap: '_sm', margin: 0, minWidth: 0 },
    caption: { color: '_textMuted', fontSize: '_sm', lineHeight: '_normal' },
  },
  variants: {
    captionSide: { bottom: {}, top: { root: { flexDirection: 'column-reverse' } } },
    align: {
      start: { root: { alignItems: 'stretch', textAlign: 'start' } },
      center: { root: { alignItems: 'center', textAlign: 'center' } },
      end: { root: { alignItems: 'flex-end', textAlign: 'end' } },
    },
  },
});

/** 插图的部件（createUi / Provider 的 components.Figure.styles 按它定制） */
export type FigurePart = (typeof figureRecipe.parts)[number];

/** 带说明的插图 */
export const Figure = _component(
  ({ caption, captionSide, align, propsCaption, children, ...rest }: FigureProps) => {
    const ui = useComponent(figureRecipe, () => ({ captionSide, align }), {
      captionSide: 'bottom',
      align: 'start',
    });
    return () => {
      const s = ui().parts;
      return (
        <figure {...mergeAttrs<'figure'>(s.root, rest)}>
          {children}
          {hasContent(caption) && (
            <figcaption {...mergeAttrs<'figcaption'>(s.caption, propsCaption)}>
              {caption}
            </figcaption>
          )}
        </figure>
      );
    };
  },
);
