import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { ScrollArea } from '@zerodep-dev/vue-tsx-pro-ui';
import { expect, it } from 'vitest';
import { mount } from '../../../test/mount';
import Horizontal from './demo/Horizontal';

it('横向相册在另一个滚动区内按视口虚拟化，跳到第五百张时保持可见行的高度', async () => {
  const host = mount(
    _component(() => () => (
      <div style={{ width: '400px' }}>
        <ScrollArea axis="x">
          <Horizontal />
        </ScrollArea>
      </div>
    )),
  );
  const viewport = host.querySelector<HTMLElement>('[role="list"][aria-label="相册"]')!;
  const items = () => viewport.querySelectorAll<HTMLElement>('[role="listitem"]');
  await expect.poll(() => viewport.clientWidth).toBe(400);
  await expect.poll(() => items().length).toBeGreaterThan(0);
  expect(items().length).toBeLessThan(12);
  expect(items()[0]!.getBoundingClientRect().height).toBeGreaterThan(100);
  const jump = [...host.querySelectorAll('button')].find(
    (b) => b.textContent?.trim() === '跳过去',
  )!;
  jump.click();
  await expect
    .poll(() => viewport.querySelector('[aria-posinset="500"]')?.getAttribute('aria-setsize'))
    .toBe('1000');
  expect(viewport.scrollLeft).toBeGreaterThan(1000);
  expect(items().length).toBeLessThan(12);
});
