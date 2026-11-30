/**
 * 数字输入框（role="spinbutton"）：外壳同 TextField，右侧带减少 / 增加按钮。参考 React Aria NumberField、WAI-ARIA Spinbutton。
 *
 *   <Field label="数量"><NumberField _value={count} min={1} max={99} /></Field>
 *   <NumberField _value={price} step={0.01} format={{ style: 'currency', currency: 'CNY' }} aria-label="单价" />
 *   <NumberField _value={amount} valueType={Decimal} step={new Decimal('0.01')} />   // 金额：Decimal 精确运算
 *   <NumberField _value={yuan} format={{ scale: 10_000, maximumFractionDigits: 2 }} suffix="万元" />  // 值是元，按万元输入
 *
 * - 值可以是 number、bigint 或 decimal.js 的 Decimal，写回时保持传入的类型（一开始为空时按 valueType）；
 *   bigint 与 Decimal 的加减、对齐步长都精确运算，不经过浮点数。表单提交的是十进制文本（FormValue），不是显示的格式。
 * - 输入时是普通文本；失焦或回车时解析、夹到 min–max、对齐到 step 后写回（snapToStep，没有浮点误差），解析不了时恢复原值；
 *   清空后写回 null。没在编辑时按 format（NumericFormat）与当前语言显示，编辑时去掉千分位。
 *   format 写了 scale（10 的整数次幂）时，显示与编辑都按缩放后的单位（值是元、输入的是万元），写回时精确移位回去；
 *   百分比（style: 'percent'）同理：值是 0.85，显示 85%，编辑时输入的也是 85。min、max、step 仍按值本身的单位。单位文字用 prefix、suffix，放在输入框里、文字的前后。
 * - 认当前语言的小数点与千分位，也认中文输入法打出的全角数字和全角句点。
 * - 认相对的输入 `+=2`、`-=2`、`*=1.5`、`/=2`（同 Unity、Blender）：按当前值算，再夹到范围、对齐步长；加减的数按输入的单位
 *   （scale、百分比）换算，乘除是倍数。给了 onRelative 时交出算法、不改自己的值：多选的属性面板对每个值各算一次。
 * - ↑ / ↓ 加减 step，Page Up / Page Down 加减 bigStep，Home / End 到 min / max；按钮不在 Tab 顺序里（键盘用方向键），
 *   按住按钮连续加减（先停 400ms，之后每 60ms 一步，同 React Aria）。
 *
 * - stepperPlacement="sides" 时减号在左、加号在右、数字居中（购物车的件数这类加减器，现成的是 Quantity）。
 *
 * 未声明的属性落到 input（主元素）上，外壳用 propsRoot。部件：Root、Prefix、Input、Suffix、Decrement、Increment（IconButton）。
 */
import { Minus, Plus } from '@lucide/icons';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { PresetIconButtonProps } from '../../base/CloseButton';
import { onBeforeUnmount, useId, type VNodeChild } from 'vue';
import { IconButton, type IconButtonProps } from '../../base/IconButton';
import { useLang } from '../../config/context';
import { useFormat, type NumericFormat } from '../../config/lang/format';
import { useFieldControl } from '../../form/Field';
import { FormValue } from '../../form/FormValue';
import { normalizeNumber, parseRelative } from '../../utils/data/number-parse';
import {
  addNumeric,
  compareNumeric,
  multiplyNumeric,
  numericKind,
  relativeNumeric,
  shiftDecimal,
  snapNumeric,
  toNumber,
  toNumericKind,
  type NumericKind,
  type NumericValue,
} from '../../utils/data/numeric';
import { mergeAttrs, mergePartProps, type PartProps } from '../../utils/props';
import {
  controlAffix,
  controlClear,
  controlIcon,
  controlParts,
  useControlAppearance,
  type ControlIconOptions,
  type ControlOptions,
} from '../control';
import { isComposingKey } from '../../utils/dom/hotkeys';

/** 值、角色与状态由组件管理 */
export type NumberFieldManaged =
  | 'value'
  | 'name'
  | 'type'
  | 'role'
  | 'inputmode'
  | 'min'
  | 'max'
  | 'step'
  | 'size'
  | 'prefix'
  | 'disabled'
  | 'readonly'
  | 'required'
  | 'aria-valuenow'
  | 'aria-valuemin'
  | 'aria-valuemax'
  | 'aria-valuetext'
  | 'aria-invalid'
  | 'aria-describedby';

/** 未声明的属性落到 input（主元素）上；外壳用 propsRoot */
export interface NumberFieldProps
  extends PartProps<'input', NumberFieldManaged>, ControlOptions, ControlIconOptions {
  /** 当前值：number、bigint 或 Decimal，父级写 _value={x}；空着时为 null。写回时保持传入的类型 */
  _value?: NumericValue | null;
  /**
   * 值一开始为空时写回的类型：'number'（默认）、'bigint'，或 Decimal 构造函数（`valueType={Decimal}`，
   * Decimal.clone 配过精度的也行）。有值以后按值本身的类型
   */
  valueType?: NumericKind;
  /** 最小值；在表单里默认按 schema（z.number().min(0)、decimalSchema 的 min） */
  min?: NumericValue;
  /** 最大值；在表单里默认按 schema */
  max?: NumericValue;
  /** 步长，默认 1（schema 是 z.number().multipleOf(0.5) 时按它）；提交时对齐到 min + n × step。bigint 至少为 1 */
  step?: NumericValue;
  /** Page Up / Page Down 的步长，默认 step × 10 */
  bigStep?: NumericValue;
  /** 表单字段名：提交的是十进制文本（不带千分位与货币符号），不是输入框里显示的格式 */
  name?: string;
  /**
   * 显示格式，如 `{ style: 'currency', currency: 'CNY' }`；写了 scale 时按缩放后的单位显示与输入：
   * 值是元、按万元输入写 `{ scale: 10_000, maximumFractionDigits: 2 }` 并配 `suffix="万元"`
   */
  format?: NumericFormat;
  /** 输入框里文字前的内容（币种符号、图标） */
  prefix?: VNodeChild;
  /** 输入框里文字后的内容：单位，如“万元”“元/件” */
  suffix?: VNodeChild;
  /** 显示减少 / 增加按钮，默认 true；只读时不显示 */
  stepper?: boolean;
  /** 加减按钮的位置：'end'（默认）两个都在结束边；'sides' 减号在起始边、加号在结束边，数字居中 */
  stepperPlacement?: 'end' | 'sides';
  /** 有值时显示清空按钮：清空后值是 null（选填的数量、金额） */
  clearable?: boolean;
  /**
   * 输入了相对的值（`+=2`、`*=1.5`）：交出按当前值算新值的函数（夹到范围、对齐步长都在里面），不改自己的值。
   * 多个值一起改时用（多选的属性面板对每个值各算一次）；没给时按自己的值算、写回
   */
  onRelative?: (apply: (current: NumericValue | null) => NumericValue) => void;
  /** 不可用 */
  disabled?: boolean;
  /** 只读：能聚焦、选中复制，不能改；不显示加减按钮 */
  readonly?: boolean;
  /** 必填 */
  required?: boolean;
  /** 校验未通过 */
  invalid?: boolean;
  /** 外壳的部件属性 */
  propsRoot?: PartProps<'div'>;
  /** 前缀的部件属性（指向输入框的 label） */
  propsPrefix?: PartProps<'label', 'for'>;
  /** 后缀（单位）的部件属性（指向输入框的 label） */
  propsSuffix?: PartProps<'label', 'for'>;
  /** 减少按钮的部件属性 */
  propsDecrement?: Omit<Partial<IconButtonProps>, 'disabled' | 'tabindex'>;
  /** 增加按钮的部件属性 */
  propsIncrement?: Omit<Partial<IconButtonProps>, 'disabled' | 'tabindex'>;
  /** 清空按钮的部件属性 */
  propsClear?: Partial<PresetIconButtonProps>;
}

/**
 * 按钮在两边时数字居中；输入框只占按钮与单位剩下的宽度（不按固有宽度去挤单位，窄的加减器里单位也放得下）。
 * 在输入框部件之后、使用方的属性之前
 */
const numberFieldStyles = css.create({ centered: { textAlign: 'center', flexBasis: 0 } });

/** 数字输入框：输入、方向键与按钮加减，提交时夹到范围并对齐步长 */
export const NumberField = _component(
  ({
    _value: value = _bindable<NumericValue | null>(null),
    valueType = 'number',
    min,
    max,
    step,
    bigStep,
    format,
    prefix,
    suffix,
    name,
    stepper = true,
    stepperPlacement = 'end',
    clearable = false,
    onRelative,
    variant,
    size,
    radius,
    disabled,
    readonly,
    required,
    invalid,
    id,
    propsRoot,
    propsPrefix,
    propsSuffix,
    icon,
    propsIcon,
    propsDecrement,
    propsIncrement,
    propsClear,
    ...rest
  }: NumberFieldProps) => {
    const lang = useLang();
    const formatter = useFormat();
    const appearance = useControlAppearance(() => ({ variant, size, radius }));
    const control = useFieldControl(() => ({ id, invalid, required, disabled, readonly }));
    // 前后缀的 label 要指向输入框：不在 Field 里、也没写 id 时用自己生成的
    const ownId = useId();
    // 范围与步长：显式写的 > 表单 schema 推出的（z.number().int().min(0)）> 不限、1
    const low = (): NumericValue | undefined => min ?? control().constraints.min;
    const high = (): NumericValue | undefined => max ?? control().constraints.max;
    const increment = (): NumericValue => step ?? control().constraints.step ?? 1;
    let input = _state.raw<HTMLInputElement | null>(null);
    // 编辑中的文字；不在编辑时为 null，显示格式化后的值
    let draft = _state<string | null>(null);
    // 写回的类型：最近一次有值时的类型；一直为空时按 valueType
    let lastKind: NumericKind | undefined;
    const kind = () => {
      if (value != null) lastKind = numericKind(value);
      return lastKind ?? valueType;
    };

    const snap = (next: NumericValue) => snapNumeric(next, increment(), low(), high(), kind());
    /** 编辑时的单位：写了 scale 按它；百分比按百分数输入（显示 85%，输入的也是 85，相当于 scale 0.01） */
    const editScale = () => format?.scale ?? (format?.style === 'percent' ? 0.01 : undefined);
    /** 缩放的位数：scale 为 10_000 时是 4（输入的数小数点右移 4 位才是值），百分比是 -2 */
    const places = () => {
      const scale = editScale();
      return scale ? Math.round(Math.log10(scale)) : 0;
    };
    /** 输入框里的十进制文本 → 值的十进制文本 */
    const unscaled = (text: string) => (places() ? shiftDecimal(text, -places()) : text);
    const plain = (next: NumericValue | null) =>
      next == null
        ? ''
        : formatter.number(next, {
            useGrouping: false,
            maximumFractionDigits: 20,
            scale: editScale(),
          });

    /**
     * 解析并写回（解析不了时恢复原值）。文字没改过、或只读与不可用时不写：只是聚焦再离开，
     * 不该把值按步长取整、夹到范围里，把表单弄脏
     */
    function commit() {
      if (draft == null) return;
      const state = control();
      if (draft === plain(value) || state.disabled || state.readonly) {
        draft = null;
        return;
      }
      const relative = parseRelative(draft, lang.code);
      if (relative) {
        // 加减的数是输入的单位（万元、百分数），换回值的单位；乘除是倍数，不换
        const operand =
          relative.operator === '+' || relative.operator === '-'
            ? unscaled(relative.operand)
            : relative.operand;
        const apply = (current: NumericValue | null) => {
          const own = current == null ? kind() : numericKind(current);
          const start = current ?? toNumericKind(low() ?? 0, own);
          return snapNumeric(
            relativeNumeric(start, relative.operator, operand, own),
            increment(),
            low(),
            high(),
            own,
          );
        };
        if (onRelative) onRelative(apply);
        else value = apply(value);
        draft = null;
        return;
      }
      const parsed = normalizeNumber(draft, lang.code);
      if (parsed === null) value = null;
      else if (parsed !== undefined) value = snap(toNumericKind(unscaled(parsed), kind()));
      draft = null;
    }

    /** 从当前值（编辑中则先解析）加减 delta 的 times 倍；没有值时从 min（或 0）开始 */
    function stepBy(delta: NumericValue, times: number) {
      const typed = draft != null ? normalizeNumber(draft, lang.code) : null;
      const current =
        draft != null ? (typed == null ? null : toNumericKind(unscaled(typed), kind())) : value;
      const offset = multiplyNumeric(delta, times, kind());
      setValue(snap(current == null ? (low() ?? 0) : addNumeric(current, offset, kind())));
    }

    /** 键盘改值：编辑中的文字跟着换，失焦时才不会被旧文字写回去 */
    function setValue(next: NumericValue) {
      value = next;
      if (draft != null) draft = plain(value);
    }

    function onKeydown(event: KeyboardEvent) {
      const state = control();
      // 输入法组合中的方向键、Enter 是给输入法的（选候选、上屏），不加减、不提交
      if (state.disabled || state.readonly || isComposingKey(event)) return;
      const lowest = low();
      const highest = high();
      const actions: Record<string, (() => void) | undefined> = {
        ArrowUp: () => stepBy(increment(), 1),
        ArrowDown: () => stepBy(increment(), -1),
        PageUp: () => (bigStep == null ? stepBy(increment(), 10) : stepBy(bigStep, 1)),
        PageDown: () => (bigStep == null ? stepBy(increment(), -10) : stepBy(bigStep, -1)),
        Home: lowest == null ? undefined : () => setValue(toNumericKind(lowest, kind())),
        End: highest == null ? undefined : () => setValue(toNumericKind(highest, kind())),
        Enter: commit,
      };
      const action = actions[event.key];
      if (!action) return;
      if (event.key !== 'Enter') event.preventDefault();
      action();
    }

    // 按住按钮不让 input 失焦：焦点留在输入框里，接着可以用方向键
    const keepFocus = (event: PointerEvent) => {
      if (document.activeElement === input) event.preventDefault();
    };

    // 按住步进按钮：先走一步，停一下后连续走；松开（在哪里松开都算）时停
    let repeat: ReturnType<typeof setTimeout> | undefined;
    // 指针按下已经走过一步，随后的 click 不再走（读屏、键盘触发的 click 照常走一步）
    let stepped = false;
    const stopRepeat = () => clearTimeout(repeat);
    /** direction 为 1 或 -1：按住时连续加减 step */
    function hold(event: PointerEvent, direction: number) {
      keepFocus(event);
      if (event.button !== 0) return;
      stepped = true;
      stepBy(increment(), direction);
      const tick = (wait: number) => {
        repeat = setTimeout(() => {
          stepBy(increment(), direction);
          tick(60);
        }, wait);
      };
      tick(400);
      window.addEventListener('pointerup', stopRepeat, { once: true });
      window.addEventListener('pointercancel', stopRepeat, { once: true });
    }
    function clickStep(direction: number) {
      if (stepped) stepped = false;
      else stepBy(increment(), direction);
    }
    onBeforeUnmount(stopRepeat);

    /** 读屏与原生属性只认 number：bigint、Decimal 转成近似的浮点数 */
    const approximate = (item: NumericValue | null | undefined) =>
      item == null ? undefined : toNumber(item);
    const isInteger = (item: NumericValue) =>
      typeof item === 'bigint' ||
      (typeof item === 'number' ? Number.isInteger(item) : item.isInteger());

    return () => {
      const state = control();
      const s = controlParts(appearance(), state);
      const inputId = state.id ?? ownId;
      const editable = !state.disabled && !state.readonly;
      const shown = draft ?? (value == null ? '' : formatter.number(value, format));
      const lowest = low();
      const highest = high();
      const integer = isInteger(increment()) && (lowest == null || isInteger(lowest));
      const atLowest = value != null && lowest != null && compareNumeric(value, lowest) <= 0;
      const atHighest = value != null && highest != null && compareNumeric(value, highest) >= 0;
      const stepping = stepper && !state.readonly;
      // 按钮在两边时数字居中；只读不显示按钮时也居中，和可编辑时对得齐
      const sides = stepperPlacement === 'sides';
      const decrement = stepping && (
        <IconButton
          {...mergePartProps<IconButtonProps>(
            {
              ...s.button,
              radius: 'full',
              icon: Minus,
              'aria-label': lang.numberDecrement,
            },
            propsDecrement,
            {
              tabindex: -1,
              disabled: !editable || atLowest,
              onPointerdown: (event: PointerEvent) => hold(event, -1),
              onClick: () => clickStep(-1),
            },
          )}
        />
      );
      const incrementButton = stepping && (
        <IconButton
          {...mergePartProps<IconButtonProps>(
            {
              ...s.button,
              radius: 'full',
              icon: Plus,
              'aria-label': lang.numberIncrement,
            },
            propsIncrement,
            {
              tabindex: -1,
              disabled: !editable || atHighest,
              onPointerdown: (event: PointerEvent) => hold(event, 1),
              onClick: () => clickStep(1),
            },
          )}
        />
      );
      return (
        <div
          {...mergeAttrs<'div'>(s.root, propsRoot)}
          data-invalid={state.invalid || undefined}
          data-disabled={state.disabled || undefined}
        >
          {sides && decrement}
          {controlIcon(s, icon, propsIcon)}
          {controlAffix(s, prefix, inputId, propsPrefix)}
          <input
            {...mergeAttrs<'input'>(
              {
                ...s.input,
                sx: [s.input.sx, sides && numberFieldStyles.centered],
                // 浏览器记下的历史值对数字框没用，还会盖住加减按钮；使用方可以改
                autocomplete: 'off',
              },
              rest,
              {
                ref: _toRef(input),
                id: inputId,
                type: 'text',
                role: 'spinbutton',
                inputmode:
                  integer && lowest != null && compareNumeric(lowest, 0) >= 0
                    ? 'numeric'
                    : 'decimal',
                value: shown,
                disabled: state.disabled,
                readonly: state.readonly,
                required: state.required,
                'aria-valuenow': approximate(value),
                'aria-valuemin': approximate(lowest),
                'aria-valuemax': approximate(highest),
                'aria-valuetext': value == null ? undefined : formatter.number(value, format),
                'aria-invalid': state.invalid || undefined,
                'aria-describedby': state.describedBy,
                onFocus: () => (draft = plain(value)),
                onInput: (event: Event) => (draft = (event.target as HTMLInputElement).value),
                onBlur: commit,
                onKeydown,
              },
            )}
          />
          {controlAffix(s, suffix, inputId, propsSuffix)}
          {clearable &&
            editable &&
            (value != null || !!draft) &&
            controlClear(s, propsClear, () => {
              draft = null;
              value = null;
              input?.focus();
            })}
          {!sides && decrement}
          {incrementButton}
          <FormValue name={name} value={value} disabled={state.disabled} />
        </div>
      );
    };
  },
);
