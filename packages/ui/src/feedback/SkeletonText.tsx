/**
 * 多行文字的骨架（div）：一段正文加载时的占位，几行 Skeleton，最后一行短一些（同 Ant Design 的 paragraph、
 * Chakra 的 SkeletonText）。行距与正文相近，换成内容时高度大致不变。各行的扫光依次错开，像一道波从上往下扫过。
 *
 *   <SkeletonText />
 *   <SkeletonText lines={5} />
 *   <SkeletonText delay={240} />      接在前面的骨架（标题、头像）后面扫
 *
 * 整块对读屏隐藏；在外层加 aria-busy。部件见 skeletonTextRecipe（createUi / Provider 的 components.SkeletonText 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { mergeAttrs, mergePartProps, type PartProps } from '../utils/props';
import { SHIMMER_STAGGER } from '../utils/style/shimmer';
import { Skeleton, type SkeletonProps, type SkeletonShapeProps } from './Skeleton';
import { useComponent } from '../config/components';

/** SkeletonText 的选项：可以在 createUi / Provider 的 components.SkeletonText.defaults 里统一设置 */
export interface SkeletonTextOptions {
  /**
   * 行数
   * @default 3
   */
  lines?: number;
}

/** 未声明的属性落到外层 div 上 */
export interface SkeletonTextProps extends PartProps<'div', 'aria-hidden'>, SkeletonTextOptions {
  /**
   * 第一行扫光的延迟（毫秒），之后每行再晚一点
   * @default 0
   */
  delay?: number;
  /** 每一行（Skeleton）的部件属性 */
  propsLine?: SkeletonShapeProps;
}

/** 多行骨架的配方：部件 root、line（一行）；档位：last（最后一行短一些） */
export const skeletonTextRecipe = css.recipe({
  name: 'SkeletonText',
  parts: ['root', 'line'],
  base: {
    // 1em 高的行加 0.5em 间隔，接近正文 1.5 的行高
    root: { display: 'flex', flexDirection: 'column', gap: '_sm' },
    line: {},
  },
  variants: {
    last: { true: { line: { width: '60%' } }, false: {} },
  },
});

/** 多行骨架的部件（createUi / Provider 的 components.SkeletonText.styles 按它定制） */
export type SkeletonTextPart = (typeof skeletonTextRecipe.parts)[number];

/** 多行文字的骨架：最后一行短一些 */
export const SkeletonText = _component(
  ({ lines, delay = 0, propsLine, ...rest }: SkeletonTextProps) => {
    const ui = useComponent(skeletonTextRecipe, () => ({ lines }), { lines: 3 });
    return () => {
      const { options, parts: s } = ui();
      const count = options.lines;
      return (
        <div {...mergeAttrs<'div'>(s.root, rest, { 'aria-hidden': true })}>
          {Array.from({ length: count }, (_, index) => (
            <Skeleton
              key={index}
              {...mergePartProps<SkeletonProps>(
                {
                  shape: 'text',
                  delay: delay + index * SHIMMER_STAGGER,
                  ...ui({ last: count > 1 && index === count - 1 }).parts.line,
                },
                propsLine,
              )}
            />
          ))}
        </div>
      );
    };
  },
);
