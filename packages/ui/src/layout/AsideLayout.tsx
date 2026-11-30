/**
 * 主栏 + 侧栏：详情页常用的两栏，主栏放长内容（概览、明细、流程），侧栏放要一直看得见的（金额、状态、清单）。
 * 宽的时候侧栏定宽、粘在顶栏下面（AppShell 的 stickyOffset），滚动主栏时它不动；窄了（容器不到 56rem）叠成一列，侧栏在后。
 *
 *   <AsideLayout aside={<><BenefitCard /><ClosingCard /></>} asideLabel="收益与关闭">
 *     <OverviewCard />
 *     <PartsCard />
 *   </AsideLayout>
 *
 * 按容器宽度而不是窗口宽度决定叠不叠：放在抽屉、分栏里也对。两栏里的块按 gap 竖排。
 * 部件见 asideLayoutRecipe（createUi / Provider 的 components.AsideLayout 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { mergeAttrs, type PartProps } from '../utils/props';
import { gapStyles, variantOf, type Space } from '../utils/style/styles';
import { space } from '../config/theme/tokens';
import { layoutVars } from '../utils/style/vars';
import { useComponent } from '../config/components';

/** AsideLayout 的选项：可以在 createUi / Provider 的 components.AsideLayout.defaults 里统一设置 */
export interface AsideLayoutOptions {
  /**
   * 侧栏的宽度（CSS 长度）
   * @default '26rem'
   */
  asideWidth?: string;
  /**
   * 侧栏粘在顶栏下面
   * @default true
   */
  sticky?: boolean;
  /**
   * 两栏之间、栏里各块之间的间距
   * @default 'md'
   */
  gap?: Space;
}

/** 未声明的属性落到外层 div 上 */
export interface AsideLayoutProps extends PartProps<'div'>, AsideLayoutOptions {
  /** 主栏和侧栏外面那层栅格的部件属性 */
  propsGrid?: PartProps<'div'>;
  /** 侧栏的内容 */
  aside: VNodeChild;
  /** 侧栏的名称（aside 的 aria-label） */
  asideLabel?: string;
  /** 主栏（div）的部件属性 */
  propsMain?: PartProps<'div'>;
  /** 侧栏（aside）的部件属性 */
  propsAside?: PartProps<'aside', 'aria-label'>;
  /** 主栏的内容 */
  children?: VNodeChild;
}

/** 一栏：里面的块竖排，间距跟两栏之间一样（继承栅格的 gap） */
const column = { display: 'flex', flexDirection: 'column', minWidth: 0, gap: 'inherit' } as const;

/**
 * 主栏 + 侧栏的配方：部件 root（容器查询的容器）、grid、main、aside。档位：间距、sticky（宽时侧栏粘在顶栏下面）
 */
export const asideLayoutRecipe = css.recipe({
  name: 'AsideLayout',
  parts: ['root', 'grid', 'main', 'aside'],
  base: {
    // 容器查询的容器：按自己的宽度决定叠不叠
    root: { containerType: 'inline-size', minWidth: 0 },
    grid: { display: 'grid', alignItems: 'start' },
    main: column,
    aside: column,
  },
  variants: {
    gap: variantOf(gapStyles, 'grid'),
    sticky: {
      true: {
        aside: {
          position: { default: null, '@container (min-width: 56rem)': 'sticky' },
          top: `calc(${layoutVars.stickyOffset} + ${space.md})`,
        },
      },
      false: {},
    },
  },
});

/** 主栏 + 侧栏的部件（createUi / Provider 的 components.AsideLayout.styles 按它定制） */
export type AsideLayoutPart = (typeof asideLayoutRecipe.parts)[number];

/** AsideLayout 的动态样式：侧栏的宽度 */
const asideLayoutDynamicStyles = css.create({
  columns: (asideWidth: string) => ({
    gridTemplateColumns: {
      default: 'minmax(0, 1fr)',
      '@container (min-width: 56rem)': `minmax(0, 1fr) ${asideWidth}`,
    },
  }),
});

/** 主栏 + 侧栏 */
export const AsideLayout = _component(
  ({
    aside,
    asideLabel,
    asideWidth,
    sticky,
    gap,
    propsMain,
    propsAside,
    children,
    propsGrid,
    ...rest
  }: AsideLayoutProps) => {
    const ui = useComponent(asideLayoutRecipe, () => ({ asideWidth, sticky, gap }), {
      asideWidth: '26rem',
      sticky: true,
      gap: 'md',
    });
    return () => {
      const { options, parts: s } = ui();
      return (
        <div {...mergeAttrs<'div'>(s.root, rest)}>
          <div
            {...mergeAttrs<'div'>(
              {
                ...s.grid,
                sx: [s.grid.sx, asideLayoutDynamicStyles.columns(options.asideWidth)],
              },
              propsGrid,
            )}
          >
            <div {...mergeAttrs<'div'>(s.main, propsMain)}>{children}</div>
            <aside {...mergeAttrs<'aside'>(s.aside, propsAside, { 'aria-label': asideLabel })}>
              {aside}
            </aside>
          </div>
        </div>
      );
    };
  },
);
