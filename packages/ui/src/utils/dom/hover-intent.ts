/**
 * 悬停浮层的开关时机（Tooltip、HoverCard 共用）：指针停留 delay 后打开，离开 closeDelay 后关闭（可以移到浮层上），
 * 键盘聚焦（:focus-visible）立即打开，按下触发器、失焦时关闭，触屏不打开（没有悬停）。
 * 同一组（createHoverGroup）里同一时间只开一个；刚关掉一个（skipDelay 内）时下一个直接打开，在一排触发器上移动不用每次等。
 * 嵌套：触发器在另一个正显示的浮层里（卡片里的链接再弹一张卡片）时，外层留着，叠在它上面；不相干的照旧关掉。
 *
 *   const tooltips = createHoverGroup();              // 模块级：所有 Tooltip 一组
 *   const hover = useHoverIntent(tooltips, () => ({ delay, closeDelay: 100, disabled }), setOpen);   // setOpen 见 openSetter
 *   trigger({ ...hover.trigger }) / <div {...hover.panel}>
 *   hover.opened(anchor, panel) / hover.closed()      // 浮层真的显示、隐藏时告诉组（关掉同组不相干的、记下关闭时间）
 */
import { onScopeDispose } from 'vue';
import type { OpenChangeReasons, SetOpen } from './open-change';

/** 组里一个正在显示的浮层 */
export interface HoverEntry {
  /** 关掉它（算指针移走） */
  close: () => void;
  /** 它的面板：触发器在里面的浮层是嵌套的，打开时不关它 */
  panel?: Element | null;
}

/** 一组悬停浮层共用的状态：正在显示的与上次关闭的时间 */
export interface HoverGroup {
  /** 正在显示的：平常只有一个；嵌套打开的从外到里排在后面 */
  shown: HoverEntry[];
  /** 上次关闭的时间（毫秒时间戳） */
  lastClosed: number;
  /** 刚关掉一个后多久之内，下一个直接打开（毫秒） */
  readonly skipDelay: number;
}

/** 新建一组悬停浮层；skipDelay 默认 300（同 Radix 的 skipDelayDuration） */
export function createHoverGroup(skipDelay = 300): HoverGroup {
  return { shown: [], lastClosed: 0, skipDelay };
}

/** useHoverIntent 每次读取的选项 */
export interface HoverIntentOptions {
  /** 指针停留多久后打开（毫秒） */
  delay: number;
  /** 指针离开多久后关闭（毫秒）：留出移到浮层上的时间 */
  closeDelay: number;
  /** 不打开 */
  disabled?: boolean;
}

/** useHoverIntent 的返回值 */
export interface HoverIntent {
  /** 展开到触发器上的事件 */
  readonly trigger: {
    onPointerenter: (event: PointerEvent) => void;
    onPointerleave: (event: PointerEvent) => void;
    onPointerdown: (event: PointerEvent) => void;
    onFocus: (event: FocusEvent) => void;
    onBlur: (event: FocusEvent) => void;
  };
  /** 展开到浮层上的事件：指针移到浮层上不关闭，离开浮层后再关闭 */
  readonly panel: {
    onPointerenter: () => void;
    onPointerleave: (event: PointerEvent) => void;
  };
  /** 立即关闭：Esc、焦点离开 */
  closeNow(reason: keyof OpenChangeReasons, event?: Event): void;
  /** 浮层显示了：关掉同组里不包着触发器 anchor 的（包着的是外层，留着）；panel 是自己的面板 */
  opened(anchor?: Element | null, panel?: Element | null): void;
  /** 浮层隐藏了：记下时间，供下一个跳过延迟 */
  closed(): void;
}

/** 悬停、聚焦打开的时机（在 setup 里调用）；setOpen 写组件的 open 并带上原因（hover、focus、trigger） */
export function useHoverIntent(
  group: HoverGroup,
  read: () => HoverIntentOptions,
  setOpen: SetOpen,
): HoverIntent {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let visible = false;
  // 同组的另一个打开了：算指针移走
  const self: HoverEntry = { close: () => setOpen(false, 'hover') };
  const leave = () => {
    const index = group.shown.indexOf(self);
    if (index >= 0) group.shown.splice(index, 1);
  };

  function schedule(next: boolean, wait: number, reason: keyof OpenChangeReasons, event?: Event) {
    clearTimeout(timer);
    if (wait <= 0) setOpen(next, reason, event);
    else timer = setTimeout(() => setOpen(next, reason, event), wait);
  }
  // 开着的是自己的外层时不算：卡片里的链接也要停留一会儿才弹，不然指针划过就弹
  const warm = (trigger: EventTarget | null) =>
    group.shown.some((entry) => !(trigger instanceof Node && entry.panel?.contains(trigger))) ||
    Date.now() - group.lastClosed < group.skipDelay;
  const closeSoon = (event: PointerEvent) => schedule(false, read().closeDelay, 'hover', event);
  const closeNow = (reason: keyof OpenChangeReasons, event?: Event) =>
    schedule(false, 0, reason, event);

  onScopeDispose(() => {
    clearTimeout(timer);
    leave();
  });

  return {
    trigger: {
      onPointerenter(event) {
        if (read().disabled || event.pointerType === 'touch') return;
        schedule(true, warm(event.currentTarget) ? 0 : read().delay, 'hover', event);
      },
      onPointerleave: closeSoon,
      onPointerdown: (event) => closeNow('trigger', event),
      onFocus(event) {
        if (read().disabled) return;
        // 只在键盘聚焦时打开；点击聚焦（按钮被按下）时不打开
        if ((event.target as Element).matches(':focus-visible')) schedule(true, 0, 'focus', event);
      },
      onBlur: (event) => closeNow('focus', event),
    },
    panel: {
      onPointerenter: () => clearTimeout(timer),
      onPointerleave: closeSoon,
    },
    closeNow,
    opened(anchor, panel) {
      visible = true;
      self.panel = panel;
      for (const entry of [...group.shown])
        if (entry !== self && !(anchor && entry.panel?.contains(anchor))) entry.close();
      if (!group.shown.includes(self)) group.shown.push(self);
    },
    closed() {
      if (visible) group.lastClosed = Date.now();
      visible = false;
      leave();
    },
  };
}
