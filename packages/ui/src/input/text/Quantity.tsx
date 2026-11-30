/**
 * 数量（加减器）：减号、数字、加号排成一行，购物车的件数、份数、人数这类小整数用。建在 NumberField 上
 * （stepperPlacement="sides"）：键盘、按住连续加减、夹到范围、表单提交都和它一样。参考淘宝 / 京东购物车的数量、
 * Ant Design Mobile Stepper。
 *
 *   <Quantity _value={count} max={stock} aria-label="购买数量" />
 *   <Field label="人数"><Quantity _value={guests} min={1} max={8} /></Field>
 *
 * 默认最小 1、步长 1（只能是整数），到了上下限对应的按钮不可用；宽度紧凑，用 components.Quantity.styles.root 或
 * propsRoot 改。其余属性同 NumberField（format、suffix、size、propsDecrement、propsIncrement……）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { useComponent } from '../../config/components';
import type { NumericValue } from '../../utils/data/numeric';
import { mergeAttrs, mergePartProps, type PartProps } from '../../utils/props';
import { NumberField, type NumberFieldProps } from './NumberField';

/** 未声明的属性落到 input 上（同 NumberField）；按钮固定在两边 */
export interface QuantityProps extends Omit<NumberFieldProps, 'stepper' | 'stepperPlacement'> {
  /** 当前值：父级写 _value={x}；清空时为 null */
  _value?: NumericValue | null;
}

/** Quantity 的状态档位：有前缀或后缀（单位）时外壳加宽 */
export interface QuantityStates {
  /** 有前缀或后缀：外壳加宽，放得下单位 */
  affix?: boolean;
}

/**
 * 数量的配方：部件 root（外壳的宽度）；状态档位 affix（有前后缀时加宽）。
 * 输入框与按钮跟着输入框（components.Input）的定制
 */
export const quantityRecipe = css.recipe({
  name: 'Quantity',
  parts: ['root'],
  base: {
    // 放得下两个按钮和三位数；在表格、列表里不被压窄
    root: { width: '8.5em', flexShrink: 0 },
  },
  variants: {
    // 再放得下两三个字的单位
    affix: { true: { root: { width: '11em' } }, false: {} },
  },
});

/** 数量的部件（createUi / Provider 的 components.Quantity.styles 按它定制） */
export type QuantityPart = (typeof quantityRecipe.parts)[number];

/** 数量：两边加减、数字居中的 NumberField，默认从 1 起、只能是整数 */
export const Quantity = _component(
  ({ _value: value = _bindable<NumericValue | null>(null), propsRoot, ...rest }: QuantityProps) => {
    const ui = useComponent(quantityRecipe, () => ({}));
    return () => (
      <NumberField
        {...mergePartProps<NumberFieldProps>({ min: 1, step: 1 }, rest, {
          stepperPlacement: 'sides',
        })}
        // 只叠样式：外壳的部件标记留给输入框
        propsRoot={
          mergeAttrs<'div'>(
            { sx: ui({ affix: rest.prefix != null || rest.suffix != null }).parts.root.sx },
            propsRoot,
          ) as PartProps<'div'>
        }
        _value={value}
        onUpdate:_value={(next: NumericValue | null) => (value = next)}
      />
    );
  },
);
