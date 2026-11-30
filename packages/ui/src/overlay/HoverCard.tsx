/**
 * 悬停卡片：指针停在触发器（通常是链接、用户名）上、或用键盘聚焦它时，弹出一张富内容卡片（用户资料、链接预览）。
 * 开关时机同 Tooltip（useHoverIntent：停留后打开、可以移到卡片上、同组只开一个、刚关掉一个时下一个直接打开），
 * 定位同 Popover（utils/dom/floating，可选箭头）。参考 Radix HoverCard。
 *
 *   <HoverCard trigger={(props) => <Link {...props} href="/u/ada">@ada</Link>}>
 *     <Avatar name="Ada Lovelace" /> …
 *   </HoverCard>
 *
 * 卡片只是预览：里面的信息要在别处也能拿到（触屏没有悬停）。卡片里可以有链接、按钮：
 * 键盘聚焦触发器打开后按 Tab 进入卡片，焦点离开触发器与卡片时关闭；Esc 关闭。
 * 用 popover="manual" 渲染在顶层，不会关掉正打开的菜单或弹出框。开关、定位、Esc 见 useHoverLayer（与 Tooltip 共用）。
 * 部件见 hoverCardRecipe（createUi / Provider 的 components.HoverCard 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useComponent } from '../config/components';
import { fontSizeStyles } from '../utils/style/typography';
import {
  anchoredPanelBase,
  floatingStyles,
  type FloatingOptions,
  type FloatingPlacement,
} from '../utils/dom/floating';
import { createHoverGroup } from '../utils/dom/hover-intent';
import { openSetter, type OpenChangeProps } from '../utils/dom/open-change';
import { useHoverLayer } from '../utils/dom/hover-layer';
import { useLazyContent, type LazyContentOptions } from '../utils/motion/presence';
import { mergeAttrs, mergeProps, type PartProps } from '../utils/props';
import { useMounted } from '../utils/dom/mounted';

/** 交给触发器的属性：展开到触发元素上（`{...props}`） */
export interface HoverCardTriggerProps {
  /** 取得触发器元素：定位的参照 */
  ref: (element: unknown) => void;
  /** 指针进入：等 delay 后打开 */
  onPointerenter: (event: PointerEvent) => void;
  /** 指针离开：稍后关闭（可以移到卡片上） */
  onPointerleave: (event: PointerEvent) => void;
  /** 按下（点击）触发器时关闭 */
  onPointerdown: (event: PointerEvent) => void;
  /** 键盘聚焦时立即打开 */
  onFocus: (event: FocusEvent) => void;
  /** 焦点离开（不是移进卡片）时关闭 */
  onBlur: (event: FocusEvent) => void;
}

/** HoverCard 的选项：可以在 createUi / Provider 的 components.HoverCard.defaults 里统一设置 */
export interface HoverCardOptions {
  /**
   * 弹出位置；空间不够时自动翻转
   * @default 'bottom'
   */
  placement?: FloatingPlacement;
  /**
   * 指针停留多久后打开（毫秒）
   * @default 700
   */
  delay?: number;
  /**
   * 指针离开多久后关闭（毫秒）
   * @default 300
   */
  closeDelay?: number;
  /**
   * 显示指向触发器的箭头
   * @default false
   */
  arrow?: boolean;
}

/** 未声明的属性落到卡片的 div 上 */
export interface HoverCardProps
  extends
    PartProps<'div', 'id' | 'popover'>,
    Pick<FloatingOptions, 'offset'>,
    LazyContentOptions,
    OpenChangeProps,
    HoverCardOptions {
  /** 是否打开：父级可以写 _open={x} 控制或得知 */
  _open?: boolean;
  /** 不打开（触发器照常渲染） */
  disabled?: boolean;
  /** 触发器：`(props) => <Link {...props} … />` */
  trigger: (props: HoverCardTriggerProps) => VNodeChild;
  /** 箭头的部件属性 */
  propsArrow?: PartProps<'span', 'aria-hidden'>;
  /** 卡片内容 */
  children?: VNodeChild;
}

/**
 * 悬停卡片的配方：部件 root（卡片）、arrow（箭头）；档位：有没有箭头。
 * 字号固定正文档：触发器常在小字、行内代码（0.9em）里，卡片不跟着缩小；嵌套的也不越来越小
 */
export const hoverCardRecipe = css.recipe({
  name: 'HoverCard',
  parts: ['root', 'arrow'],
  base: {
    root: [
      ...anchoredPanelBase,
      fontSizeStyles.md,
      { padding: '_md', maxWidth: 'min(22em, calc(100vw - 2em))' },
    ],
    arrow: {},
  },
  variants: {
    arrow: { true: { root: [floatingStyles.withArrow] } },
  },
});

/** 悬停卡片的部件（createUi / Provider 的 components.HoverCard.styles 按它定制） */
export type HoverCardPart = (typeof hoverCardRecipe.parts)[number];

/** 所有悬停卡片一组：同一时间只开一个 */
const hoverCards = createHoverGroup();

/** 悬停卡片：悬停或键盘聚焦时在触发器旁边显示富内容 */
export const HoverCard = _component(
  ({
    _open: open = _bindable(false),
    onOpenChange,
    placement,
    offset,
    delay,
    closeDelay,
    disabled = false,
    arrow,
    trigger,
    propsArrow,
    lazy = true,
    children,
    ...rest
  }: HoverCardProps) => {
    // 面板挂载后才渲染：关着时本来就看不见；服务端渲染时也不输出，触发器在 <p> 里时 <div> 不会把段落提前截断，水合对得上
    const mounted = useMounted();
    const showContent = useLazyContent(
      () => open,
      () => lazy,
    );
    const ui = useComponent(hoverCardRecipe, () => ({ placement, delay, closeDelay, arrow }), {
      placement: 'bottom',
      delay: 700,
      closeDelay: 300,
      arrow: false,
    });
    const layer = useHoverLayer(
      hoverCards,
      () => {
        const { placement, delay, closeDelay } = ui().options;
        return { open, disabled, placement, offset, delay, closeDelay };
      },
      openSetter(
        () => open,
        (next) => (open = next),
        () => onOpenChange,
      ),
    );

    return () => {
      const { options, parts: s } = ui();
      return (
        <>
          {trigger({
            ref: layer.anchorRef,
            ...layer.hover.trigger,
            // Tab 进卡片（下一个可聚焦元素）时不关
            onBlur: (event: FocusEvent) => {
              if (!layer.contains(event.relatedTarget)) layer.hover.closeNow('focus', event);
            },
          })}
          {mounted.value && (
            <div
              {...mergeAttrs<'div'>(s.root, rest, {
                ref: layer.panelRef,
                id: layer.id,
                popover: 'manual',
                ...layer.hover.panel,
                onFocusout: (event: FocusEvent) => {
                  if (!layer.contains(event.relatedTarget)) layer.hover.closeNow('focus', event);
                },
              })}
              data-state={open && !disabled ? 'open' : 'closed'}
            >
              {showContent() && children}
              {options.arrow && (
                <span {...layer.arrowProps(mergeProps<'span'>(s.arrow, propsArrow))} />
              )}
            </div>
          )}
        </>
      );
    };
  },
);
