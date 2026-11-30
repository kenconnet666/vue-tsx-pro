// DragHandle 在真实浏览器里：按住把手往下拖过两项，松开后这一项排到那里（列表的 ref 落在组件上也能拖）
import { expect, it } from 'vitest';
import { mount } from '../../../../test/mount';
import { until } from '../../../../test/until';
import Steps from '../demo/Steps';

const tick = () => new Promise((resolve) => setTimeout(resolve, 50));
const order = (root: Element) =>
  [...root.querySelectorAll<HTMLElement>('[data-sortable-item]')].map(
    (item) => item.dataset.sortableItem,
  );

it('按住把手拖过两行，松开后排到那里', async () => {
  const root = mount(Steps);
  const handle = await until(
    () => root.querySelector<HTMLElement>('[data-sortable-handle="提交申请"]') ?? undefined,
  );
  const from = handle.getBoundingClientRect();
  // 拖到第三项（采购询价）的中线下面一点：越过两项的中线
  const third = root
    .querySelector<HTMLElement>('[data-sortable-item="采购询价"]')!
    .getBoundingClientRect();
  const x = from.left + from.width / 2;
  const init = (y: number): PointerEventInit => ({
    bubbles: true,
    pointerId: 5,
    pointerType: 'mouse',
    button: 0,
    buttons: 1,
    isPrimary: true,
    clientX: x,
    clientY: y,
  });
  const start = from.top + from.height / 2;
  const row = handle.closest<HTMLElement>('[data-sortable-item]')!.getBoundingClientRect();
  // 被拖的项的中线要过第三项的中线：指针位移 = 两中线的距离 + 6px
  const end = start + (third.top + third.height / 2 - (row.top + row.height / 2)) + 6;
  handle.dispatchEvent(new PointerEvent('pointerdown', init(start)));
  for (let step = 1; step <= 10; step++) {
    handle.dispatchEvent(
      new PointerEvent('pointermove', init(start + ((end - start) * step) / 10)),
    );
    await tick();
  }
  handle.dispatchEvent(new PointerEvent('pointerup', init(end)));
  await tick();
  expect(order(root).join()).toBe('部门审批,采购询价,提交申请,合同签订,到货验收');
});
