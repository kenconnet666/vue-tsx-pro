// 预览要把 usePanZoom 的输入事件接到视口上，工具栏和视口操作的是同一份变换。
import { expect, it } from 'vitest';
import { nextTick } from 'vue';
import { mount } from '../../../test/mount';
import Picture from './demo/Picture';

it('拖动平移头像，按钮围绕中心缩放，复位清除平移和缩放', async () => {
  const root = mount(Picture);
  const view = root.querySelector<HTMLElement>('[role="region"][aria-label="头像预览"]')!;
  const content = view.querySelector('[data-scope="avatar"]')!.parentElement!;
  const matrix = () => new DOMMatrixReadOnly(getComputedStyle(content).transform);
  const pointer = (type: string, x: number, y: number) =>
    new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX: x, clientY: y });
  view.dispatchEvent(pointer('pointerdown', 20, 20));
  view.dispatchEvent(pointer('pointermove', 70, 35));
  view.dispatchEvent(pointer('pointerup', 70, 35));
  // 浏览器在松手后还会发 click，拖动工具会吞掉它。
  view.click();
  await nextTick();
  expect([matrix().e, matrix().f]).toEqual([50, 15]);

  root.querySelector<HTMLButtonElement>('button[aria-label="放大"]')!.click();
  await nextTick();
  expect(matrix().a).toBeCloseTo(1.25);
  expect(root.querySelector('button[aria-label="缩放 125%，点击回到原大"]')).not.toBeNull();
  root.querySelector<HTMLButtonElement>('button[aria-label="复位"]')!.click();
  await nextTick();
  expect([matrix().a, matrix().e, matrix().f]).toEqual([1, 0, 0]);
});
