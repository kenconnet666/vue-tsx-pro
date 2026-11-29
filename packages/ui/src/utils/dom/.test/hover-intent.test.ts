// useHoverIntent：停留 delay 后打开、离开 closeDelay 后关闭（带原因）；同组只开一个（嵌套的外层留着），刚关掉一个时下一个直接打开
import { effectScope } from 'vue';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createHoverGroup, useHoverIntent } from '../hover-intent';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const enter = new PointerEvent('pointerenter', { pointerType: 'mouse' });
const leave = new PointerEvent('pointerleave', { pointerType: 'mouse' });

function create(group = createHoverGroup()) {
  const state = { open: false, reasons: [] as string[] };
  const scope = effectScope();
  const hover = scope.run(() =>
    useHoverIntent(
      group,
      () => ({ delay: 500, closeDelay: 100 }),
      (next, reason) => {
        state.open = next;
        state.reasons.push(reason);
      },
    ),
  )!;
  return { state, hover, group };
}

it('停留 delay 后打开；离开后 closeDelay 内移到浮层上不关', () => {
  const { state, hover } = create();
  hover.trigger.onPointerenter(enter);
  vi.advanceTimersByTime(499);
  expect(state.open).toBe(false);
  vi.advanceTimersByTime(1);
  expect(state.open).toBe(true);
  hover.trigger.onPointerleave(leave);
  vi.advanceTimersByTime(50);
  hover.panel.onPointerenter();
  vi.advanceTimersByTime(1000);
  expect(state.open).toBe(true);
  // 关闭的原因：离开浮层是 hover，Esc 是 escape
  hover.panel.onPointerleave(leave);
  vi.advanceTimersByTime(100);
  hover.closeNow('escape');
  expect(state.reasons).toEqual(['hover', 'hover', 'escape']);
});

it('触屏不打开；同组打开另一个时关掉前一个，刚关掉时下一个不用等', () => {
  const first = create();
  const second = create(first.group);
  first.hover.trigger.onPointerenter(new PointerEvent('pointerenter', { pointerType: 'touch' }));
  vi.advanceTimersByTime(1000);
  expect(first.state.open).toBe(false);

  first.hover.trigger.onPointerenter(enter);
  vi.advanceTimersByTime(500);
  first.hover.opened();
  second.hover.trigger.onPointerenter(enter);
  expect(second.state.open).toBe(true);
  second.hover.opened();
  expect(first.state.open).toBe(false);
});

it('嵌套：触发器在外层浮层里时，内层也要停留才打开，打开后外层留着', () => {
  const outer = create();
  const inner = create(outer.group);
  const panel = document.createElement('div');
  const anchor = panel.appendChild(document.createElement('a'));
  // 外层开着
  outer.hover.trigger.onPointerenter(enter);
  vi.advanceTimersByTime(500);
  outer.hover.opened(null, panel);
  // 内层的触发器在外层面板里：不跳过延迟（currentTarget 要真的派发事件才有）
  anchor.addEventListener('pointerenter', (event) =>
    inner.hover.trigger.onPointerenter(event as PointerEvent),
  );
  anchor.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
  expect(inner.state.open).toBe(false);
  vi.advanceTimersByTime(500);
  expect(inner.state.open).toBe(true);
  inner.hover.opened(anchor, document.createElement('div'));
  expect(outer.state.open).toBe(true);
  expect(outer.group.shown).toHaveLength(2);
  inner.hover.closed();
  expect(outer.group.shown).toHaveLength(1);
});
