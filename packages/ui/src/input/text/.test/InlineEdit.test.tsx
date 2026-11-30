// InlineEdit：点一下变成输入框，Enter 保存、Esc 取消；onSave 返回原因时留在编辑状态；没改动时不调用；不可用时不能编辑
import { describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { mount } from '../../../utils/.test/mount';
import { InlineEdit } from '../InlineEdit';

const flush = async () => {
  await nextTick();
  await Promise.resolve();
  await nextTick();
};

function type(root: Element, text: string) {
  const input = root.querySelector('input')!;
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  return input;
}

const press = (element: Element, key: string) =>
  element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

describe('InlineEdit', () => {
  it('点一下变成输入框，Enter 保存并写回；读屏名称带上当前值', async () => {
    let title = _state('采购计划');
    const root = mount(() => <InlineEdit _value={title} aria-label="标题" />);
    const view = root.querySelector('button')!;
    expect(view.getAttribute('aria-label')).toBe('标题，采购计划');
    view.click();
    await flush();
    const input = type(root, '年度采购计划');
    press(input, 'Enter');
    await flush();
    expect(title).toBe('年度采购计划');
    expect(root.querySelector('input')).toBeNull();
  });

  it('Esc 取消：值不变', async () => {
    let title = _state('采购计划');
    const root = mount(() => <InlineEdit _value={title} aria-label="标题" />);
    root.querySelector('button')!.click();
    await flush();
    press(type(root, '别的'), 'Escape');
    await flush();
    expect(title).toBe('采购计划');
    expect(root.textContent).toContain('采购计划');
  });

  it('onSave 返回原因：留在编辑状态、写出原因，值不改；没改动时不调用', async () => {
    let title = _state('采购计划');
    const onSave = vi.fn(async (next: string) => (next.length > 4 ? '最多 4 个字' : undefined));
    const root = mount(() => <InlineEdit _value={title} aria-label="标题" onSave={onSave} />);
    root.querySelector('button')!.click();
    await flush();
    press(root.querySelector('input')!, 'Enter');
    await flush();
    expect(onSave).not.toHaveBeenCalled();
    root.querySelector('button')!.click();
    await flush();
    press(type(root, '年度采购计划'), 'Enter');
    await flush();
    expect(onSave).toHaveBeenCalledWith('年度采购计划');
    expect(root.querySelector('[role="alert"]')!.textContent).toBe('最多 4 个字');
    expect(root.querySelector('input')!.getAttribute('aria-invalid')).toBe('true');
    expect(title).toBe('采购计划');
  });

  it('空着时显示占位文字；不可用时不能编辑', async () => {
    const root = mount(() => <InlineEdit _value="" placeholder="添加备注" disabled />);
    const view = root.querySelector('button')!;
    expect(view.textContent).toBe('添加备注');
    view.click();
    await flush();
    expect(root.querySelector('input')).toBeNull();
  });
});
