/**
 * 跑马灯（div）：内容循环滚动（合作伙伴 logo、公告、标签墙）。纯 CSS 动画：内容复制一份接在后面，
 * 平移到正好一份的长度时与开头重合，无缝循环。
 *
 *   <Marquee speed={40} pauseOnHover aria-label="合作伙伴">
 *     {partners.map((partner) => <img src={partner.logo} alt={partner.name} />)}
 *   </Marquee>
 *
 * - 方向 left / right / up / down；speed 是每秒多少 px（按一份内容的长度换算成动画时长，内容变化时重新量）；
 * - 指针悬停、焦点在里面时暂停（pauseOnHover）；paused 由外部控制（WCAG 2.2.2：给用户一个暂停按钮）；
 * - 减少动态效果时不滚动，内容可以手动滚动查看（容器可以聚焦，键盘也能滚）；
 * - role="marquee"（ARIA 的跑马灯角色，用 aria-label 命名）；复制的那份对读屏隐藏且不可聚焦（inert），读屏只念一遍。
 *
 * 部件见 marqueeRecipe（createUi / Provider 的 components.Marquee 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useReducedMotion } from '../utils/dom/media-query';
import { useResizeObserver } from '../utils/dom/resize';
import { mergeAttrs, type PartProps } from '../utils/props';
import {
  focusRingStyles,
  gapStyles,
  variantOf,
  type Space,
  type StyleTable,
} from '../utils/style/styles';
import { useComponent } from '../config/components';

/** 滚动方向 */
export interface MarqueeDirections {
  /** 向左（默认） */
  left: unknown;
  /** 向右 */
  right: unknown;
  /** 向上 */
  up: unknown;
  /** 向下 */
  down: unknown;
}

/** Marquee 的选项：可以在 createUi / Provider 的 components.Marquee.defaults 里统一设置 */
export interface MarqueeOptions {
  /**
   * 滚动方向
   * @default 'left'
   */
  direction?: keyof MarqueeDirections;
  /**
   * 速度：每秒多少 px
   * @default 40
   */
  speed?: number;
  /**
   * 指针悬停、焦点在里面时暂停
   * @default true
   */
  pauseOnHover?: boolean;
  /**
   * 两端渐隐
   * @default false
   */
  fade?: boolean;
  /**
   * 项之间（以及两份之间）的间距
   * @default 'lg'
   */
  gap?: Space;
}

/** 未声明的属性落到外层 div 上 */
export interface MarqueeProps extends PartProps<'div', 'role' | 'tabindex'>, MarqueeOptions {
  /** 暂停 */
  paused?: boolean;
  /** 动画层的部件属性 */
  propsTrack?: PartProps<'div'>;
  /** 每一份内容的部件属性 */
  propsGroup?: PartProps<'div'>;
  /** 内容 */
  children?: VNodeChild;
}

const scrollX = css.keyframes({
  from: { transform: 'none' },
  to: { transform: 'translateX(-50%)' },
});
const scrollY = css.keyframes({
  from: { transform: 'none' },
  to: { transform: 'translateY(-50%)' },
});

/** 竖着滚动：三层都竖排，动画换成纵向 */
const verticalParts = {
  root: { flexDirection: 'column' },
  track: {
    flexDirection: 'column',
    width: 'auto',
    height: 'max-content',
    animationName: { default: scrollY, _reducedMotion: 'none' },
  },
  group: { flexDirection: 'column' },
} as const;

/**
 * 跑马灯的配方：部件 root、track（做动画的那一层）、group（一份内容）。
 * 档位：方向、间距、悬停暂停、paused、mask（两端渐隐，按方向）、copy（复制的那份）
 */
export const marqueeRecipe = css.recipe({
  name: 'Marquee',
  parts: ['root', 'track', 'group'],
  base: {
    root: {
      display: 'flex',
      overflow: { default: 'hidden', _reducedMotion: 'auto' },
    },
    // 两份内容并排；平移 -50% 正好是一份（含它后面的间距）
    track: {
      display: 'flex',
      flexShrink: 0,
      width: 'max-content',
      animationName: { default: scrollX, _reducedMotion: 'none' },
      animationTimingFunction: 'linear',
      animationIterationCount: 'infinite',
    },
    group: { display: 'flex', flexShrink: 0, alignItems: 'center' },
  },
  variants: {
    direction: {
      left: {},
      right: { track: { animationDirection: 'reverse' } },
      up: verticalParts,
      down: {
        ...verticalParts,
        track: { ...verticalParts.track, animationDirection: 'reverse' },
      },
    },
    gap: variantOf(gapStyles, 'group'),
    pauseOnHover: {
      true: {
        track: {
          animationPlayState: { default: 'running', _hover: 'paused', _focusWithin: 'paused' },
        },
      },
      false: {},
    },
    paused: { true: { track: { animationPlayState: 'paused' } }, false: {} },
    mask: {
      none: {},
      inline: {
        root: {
          maskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
        },
      },
      block: {
        root: {
          maskImage: 'linear-gradient(to bottom, transparent, black 10%, black 90%, transparent)',
        },
      },
    },
    // 不滚动时用不着复制的那份
    copy: { true: { group: { display: { default: null, _reducedMotion: 'none' } } }, false: {} },
  },
});

/** 跑马灯的部件（createUi / Provider 的 components.Marquee.styles 按它定制） */
export type MarqueePart = (typeof marqueeRecipe.parts)[number];

/** Marquee 的样式：每份内容后面的间距（横排时在行尾、竖排时在下方），与项之间的 gap 一样宽 */
export const marqueeTrailStyles: Readonly<Record<'inline' | 'block', StyleTable<Space>>> = {
  inline: css.create({
    none: { paddingInlineEnd: '_none' },
    xs: { paddingInlineEnd: '_xs' },
    sm: { paddingInlineEnd: '_sm' },
    md: { paddingInlineEnd: '_md' },
    lg: { paddingInlineEnd: '_lg' },
    xl: { paddingInlineEnd: '_xl' },
  }),
  block: css.create({
    none: { paddingBlockEnd: '_none' },
    xs: { paddingBlockEnd: '_xs' },
    sm: { paddingBlockEnd: '_sm' },
    md: { paddingBlockEnd: '_md' },
    lg: { paddingBlockEnd: '_lg' },
    xl: { paddingBlockEnd: '_xl' },
  }),
};

// 时长是任意值，用动态样式；单独一个 create，见 COMPONENTS.md §4
/** Marquee 的样式：duration（一圈的时长） */
const marqueeDynamicStyles = css.create({
  duration: (seconds: number) => ({ animationDuration: `${seconds}s` }),
});

/** 跑马灯：内容复制一份，纯 CSS 无缝循环滚动 */
export const Marquee = _component(
  ({
    direction,
    speed,
    pauseOnHover,
    paused = false,
    fade,
    gap,
    propsTrack,
    propsGroup,
    children,
    ...rest
  }: MarqueeProps) => {
    let group = _state.raw<HTMLElement | null>(null);
    // 一份内容（含间距）的长度：换算动画时长
    let length = _state(0);
    // 减少动态效果时变成手动滚动的区域：键盘要能聚焦它才能滚动
    const reducedMotion = useReducedMotion();
    const ui = useComponent(marqueeRecipe, () => ({ direction, speed, pauseOnHover, fade, gap }), {
      direction: 'left',
      speed: 40,
      pauseOnHover: true,
      fade: false,
      gap: 'lg',
    });
    const vertical = () => {
      const { direction } = ui().options;
      return direction === 'up' || direction === 'down';
    };
    /** 这次渲染的状态：暂停、两端渐隐按方向 */
    const state = () => ({
      paused,
      mask: ui().options.fade ? (vertical() ? 'block' : 'inline') : 'none',
    });

    useResizeObserver(
      () => group,
      () => {
        if (group) length = vertical() ? group.offsetHeight : group.offsetWidth;
      },
    );

    const renderGroup = (copy: boolean) => {
      const { options, parts: s } = ui({ ...state(), copy });
      return (
        <div
          {...mergeAttrs<'div'>(
            {
              ...s.group,
              sx: [
                s.group.sx,
                // 每份后面留一个间距：两份之间与项之间一样宽
                marqueeTrailStyles[vertical() ? 'block' : 'inline'][options.gap],
              ],
            },
            propsGroup,
            copy ? { 'aria-hidden': true, inert: true } : { ref: _toRef(group) },
          )}
        >
          {children}
        </div>
      );
    };

    return () => {
      const { options, parts: s } = ui(state());
      return (
        <div
          {...mergeAttrs<'div'>(
            {
              ...s.root,
              sx: [s.root.sx, reducedMotion.value && focusRingStyles.visible],
            },
            rest,
            // 减少动态效果时改成手动滚动：要能聚焦到，不让使用方的 tabindex 改掉
            { role: 'marquee', tabindex: reducedMotion.value ? 0 : undefined },
          )}
          data-direction={options.direction}
          data-paused={paused || undefined}
        >
          <div
            {...mergeAttrs<'div'>(
              {
                ...s.track,
                sx: [
                  s.track.sx,
                  marqueeDynamicStyles.duration(Math.max(length, 1) / Math.max(options.speed, 1)),
                ],
              },
              propsTrack,
            )}
          >
            {renderGroup(false)}
            {renderGroup(true)}
          </div>
        </div>
      );
    };
  },
);
