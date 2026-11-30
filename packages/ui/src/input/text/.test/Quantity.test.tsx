// Quantity：减号在前、加号在后，默认从 1 起、步长 1；双向绑定与上下限同 NumberField
import { describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { mount } from '../../../utils/.test/mount';
import type { NumericValue } from '../../../utils/data/numeric';
import { NumberField } from '../NumberField';
import { Quantity } from '../Quantity';

describe('Quantity', () => {
  it('减号、输入框、加号依次排；点按钮加减并写回，到了默认的下限 1 减号不可用', async () => {
    let count = _state<NumericValue | null>(2);
    const root = mount(() => <Quantity _value={count} max={3} aria-label="购买数量" />);
    const order = [...root.querySelectorAll('button, input')].map(
      (node) => node.getAttribute('aria-label') ?? node.tagName,
    );
    expect(order).toEqual(['减少', '购买数量', '增加']);
    const [minus, plus] = root.querySelectorAll('button');
    minus!.click();
    await nextTick();
    expect(count).toBe(1);
    expect(minus!.disabled).toBe(true);
    plus!.click();
    plus!.click();
    await nextTick();
    expect(count).toBe(3);
    expect(plus!.disabled).toBe(true);
  });

  it('只能是整数：输入的小数对齐到步长；输入框的键盘是数字键盘', async () => {
    let count = _state<NumericValue | null>(1);
    const root = mount(() => <Quantity _value={count} aria-label="份数" />);
    const input = root.querySelector('input')!;
    expect(input.getAttribute('inputmode')).toBe('numeric');
    input.dispatchEvent(new FocusEvent('focus'));
    input.value = '4.6';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new FocusEvent('blur'));
    await nextTick();
    expect(count).toBe(5);
  });

  it('NumberField 的 stepperPlacement="sides" 也是这样排；默认 end 两个按钮都在后面', () => {
    const labels = (root: Element) =>
      [...root.querySelectorAll('button, input')].map((node) => node.getAttribute('aria-label'));
    const sides = mount(() => <NumberField stepperPlacement="sides" aria-label="值" />);
    expect(labels(sides)).toEqual(['减少', '值', '增加']);
    const end = mount(() => <NumberField aria-label="值" />);
    expect(labels(end)).toEqual(['值', '减少', '增加']);
  });
});
