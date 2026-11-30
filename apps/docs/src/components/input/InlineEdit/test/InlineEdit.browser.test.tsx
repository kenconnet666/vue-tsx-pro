// InlineEdit 在真实浏览器里：点文字进入编辑、输入后 Enter 保存、焦点回到文字；Esc 取消；保存被拒时写出原因
import { expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { mount } from '../../../../test/mount';
import { until } from '../../../../test/until';
import Save from '../demo/Save';
import Task from '../demo/Task';

it('点标题进入编辑，改完 Enter 保存，焦点回到标题上', async () => {
  const root = mount(Task);
  const view = await until(
    () => root.querySelector<HTMLButtonElement>('[aria-label^="任务标题"]') ?? undefined,
  );
  await userEvent.click(view);
  const input = await until(() => root.querySelector<HTMLInputElement>('input') ?? undefined);
  expect(document.activeElement).toBe(input);
  await userEvent.fill(input, '核对报价单');
  await userEvent.keyboard('{Enter}');
  await until(() => root.textContent?.includes('当前标题：核对报价单'));
  await until(() => document.activeElement?.getAttribute('aria-label') === '任务标题，核对报价单');
});

it('Esc 取消：标题不变', async () => {
  const root = mount(Task);
  await userEvent.click(await until(() => root.querySelector('[aria-label^="任务标题"]')!));
  const input = await until(() => root.querySelector<HTMLInputElement>('input') ?? undefined);
  await userEvent.fill(input, '别的');
  await userEvent.keyboard('{Escape}');
  await until(() => root.querySelector('input') === null);
  expect(root.textContent).toContain('当前标题：核对供应商报价');
});

it('改成重名：转圈后写出原因、留在编辑状态', async () => {
  const root = mount(Save);
  await userEvent.click(await until(() => root.querySelector('[aria-label^="仓库名称"]')!));
  const input = await until(() => root.querySelector<HTMLInputElement>('input') ?? undefined);
  await userEvent.fill(input, '华东仓');
  await userEvent.keyboard('{Enter}');
  const alert = await until(() => root.querySelector('[role="alert"]'));
  expect(alert!.textContent).toBe('已经有叫“华东仓”的仓库了');
  expect(root.querySelector('input')).not.toBeNull();
});
