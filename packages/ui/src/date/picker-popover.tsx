/**
 * 日期、时间选择器共用的打开按钮与弹层（DatePicker、DateRangePicker、TimePicker），以及日历旁边的快捷选项：
 * 输入框外壳是定位的锚点，后缀里的按钮打开，弹层是 role="dialog" 的原生 popover（Esc、点外部关闭）；
 * 关闭时焦点还给按钮（外壳不可聚焦）；分段里按 Alt + ↓ 打开（同原生 select）。在组件 setup 里调用。
 *
 *   const picker = usePickerPopover(() => ({ open, editable, label: lang.datePickerOpen }), {
 *     toggle: setOpen,
 *     shown: (panel) => panel.querySelector('…')?.focus(),
 *   });
 *   <DateField propsRoot={{ ref: picker.anchorRef }} onKeydown={picker.onKeydown} suffix={picker.button(CalendarDays, propsButton)} />
 *   {picker.panel(propsPopover, open && <Calendar … />)}
 *
 * 弹层里的部件见 pickerRecipe（createUi / Provider 的 components.DatePicker 按它定制，三个选择器共用）。
 */
import { useId, type VNodeChild } from 'vue';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { Button, type ButtonProps } from '../base/Button';
import type { IconData } from '../base/Icon';
import { IconButton, type IconButtonProps } from '../base/IconButton';
import { useRecipe, type PartLayer } from '../config/styles';
import { useComponent } from '../config/components';
import { inputRecipe } from '../input/control';
import { anchoredPanelSx, useAnchoredPopover, type FloatingPlacement } from '../utils/dom/floating';
import { focusFirst } from '../utils/dom/focus';
import type { SetOpen } from '../utils/dom/open-change';
import { toElement } from '../utils/dom/element';
import { mergeAttrs, mergePartProps, type PartProps } from '../utils/props';
import type { TextSize } from '../utils/style/typography';

/**
 * 日期、时间选择器的配方（DatePicker、DateRangePicker、TimePicker 共用）：部件 popover（弹层）、
 * presets（快捷选项那一列）、preset、main（放日历与“今天”的那一栏）、footer（“今天”那一行）、
 * inWeek（选周时已选那一周的另外六天）、separator（区间两段之间的“–”）、list（时间列表）、now（“此刻”）。
 * 档位：kind（哪一种选择器：日历与快捷选项横排，时间列表竖排）
 */
export const pickerRecipe = css.recipe({
  name: 'DatePicker',
  parts: [
    'popover',
    'presets',
    'preset',
    'main',
    'footer',
    'today',
    'inWeek',
    'separator',
    'list',
    'now',
  ],
  base: {
    popover: {},
    // 一列，靠日历那边有分隔线
    presets: {
      display: 'flex',
      flexDirection: 'column',
      gap: '_xs',
      paddingInlineEnd: '_sm',
      borderInlineEndWidth: '_xs',
      borderInlineEndStyle: 'solid',
      borderInlineEndColor: '_borderMuted',
    },
    // 按钮文字靠左
    preset: { justifyContent: 'flex-start' },
    main: { display: 'flex', flexDirection: 'column', gap: '_xs' },
    footer: {
      display: 'flex',
      justifyContent: 'center',
      paddingBlockStart: '_xs',
      borderBlockStartWidth: '_xs',
      borderBlockStartStyle: 'solid',
      borderBlockStartColor: '_borderMuted',
    },
    inWeek: {
      backgroundColor: { default: '_accentSoft', _hover: '_accentSoftHover' },
      color: '_accentText',
    },
    separator: { flexShrink: 0, paddingInline: '_xs', color: '_textMuted' },
    // 弹层与输入框同宽，列表最多十来项高，其余滚动
    list: { maxHeight: '16em' },
    now: { marginTop: '_xs' },
  },
  variants: {
    kind: {
      date: { popover: { display: 'flex', alignItems: 'flex-start', gap: '_sm', padding: '_sm' } },
      range: { popover: { display: 'flex', alignItems: 'flex-start', gap: '_sm', padding: '_sm' } },
      time: { popover: { display: 'flex', flexDirection: 'column', padding: '_xs' } },
    },
  },
});

/** 日期、时间选择器的部件（createUi / Provider 的 components.DatePicker.styles 按它定制） */
export type PickerPart = (typeof pickerRecipe.parts)[number];

/** 选择器上的打开按钮与弹层的部件属性 */
export interface PickerPopoverParts {
  /** 弹出位置，默认 bottom-start；空间不够时自动翻转 */
  placement?: FloatingPlacement;
  /** 打开按钮的部件属性 */
  propsButton?: Omit<
    Partial<IconButtonProps>,
    'onClick' | 'disabled' | 'aria-haspopup' | 'aria-expanded' | 'aria-controls'
  >;
  /** 弹层的部件属性 */
  propsPopover?: PartProps<'div', 'id' | 'popover' | 'role'>;
}

/** usePickerPopover 每次渲染读取的状态 */
export interface PickerPopoverState {
  /** 哪一种选择器：弹层的排法（pickerRecipe 的 kind） */
  kind: 'date' | 'range' | 'time';
  /** 是否打开 */
  open: boolean;
  /** 能不能打开：不可用、只读时按钮也不可用 */
  editable: boolean;
  /** 按钮与弹层的名称（“选择日期”） */
  label: string;
  /** 弹出位置 */
  placement?: FloatingPlacement;
  /** 弹层与输入框同宽（时间列表） */
  matchWidth?: boolean;
  /** 控件的字号档位：弹层渲染在顶层、不继承输入框的字号，按它设置 */
  size?: TextSize;
}

/** usePickerPopover 的回调 */
export interface PickerPopoverEvents {
  /** 打开或关闭（按钮、Alt + ↓、Esc、点外部）：写回组件的 open 并通知 onOpenChange，一般是组件的 openSetter */
  toggle: SetOpen;
  /** 打开后、第一次定位完成时：把焦点交给弹层里合适的元素 */
  shown: (panel: HTMLElement) => void;
}

/** 选择器的打开按钮与弹层 */
export function usePickerPopover(read: () => PickerPopoverState, events: PickerPopoverEvents) {
  const id = useId();
  let anchor = _state.raw<HTMLElement | null>(null);
  let panel = _state.raw<HTMLElement | null>(null);
  let trigger = _state.raw<HTMLElement | null>(null);
  // 打开按钮放在输入框外壳里：用外壳配方的 button 部件（带 components.Input.styles 的定制）
  const shell = useRecipe(inputRecipe);
  const ui = useComponent(pickerRecipe, () => ({}));
  /** 弹层里各部件的默认层（按选择器的种类） */
  const parts = () => ui({ kind: read().kind }).parts;

  const { onToggle } = useAnchoredPopover(
    () => {
      const { open, placement = 'bottom-start', matchWidth } = read();
      return { open, anchor, panel, floating: { placement, matchWidth }, restoreFocus: trigger };
    },
    { close: (reason, event) => events.toggle(false, reason, event), shown: events.shown },
  );

  return {
    /** 弹层的 id（按钮的 aria-controls）；弹层里的元素可以据此派生自己的 id */
    id,
    /** 弹层里各部件的默认层（pickerRecipe，跟着 components.DatePicker 的定制） */
    parts,
    /** 输入框外壳（锚点）：放进 propsRoot 的 ref */
    anchorRef: (element: unknown) => (anchor = toElement(element)),
    /** 输入框外壳：选完日期后把焦点交给其中的某一段 */
    get anchor() {
      return anchor;
    },
    /** 分段上的 keydown：Alt + ↓ 打开 */
    onKeydown: (event: KeyboardEvent) => {
      if (!event.altKey || event.key !== 'ArrowDown' || !read().editable) return;
      event.preventDefault();
      events.toggle(true, 'trigger', event);
    },
    /** 输入框后缀里的打开按钮 */
    button(icon: IconData, user?: PickerPopoverParts['propsButton']) {
      const { open, editable, label } = read();
      return (
        <IconButton
          {...mergePartProps<IconButtonProps>(
            { ...shell().button, radius: 'full', icon, 'aria-label': label },
            user,
            {
              ref: (element: unknown) => (trigger = toElement(element)),
              disabled: !editable,
              'aria-haspopup': 'dialog',
              'aria-expanded': open,
              'aria-controls': id,
              onClick: (event: MouseEvent) => events.toggle(!open, 'trigger', event),
            },
          )}
        />
      );
    },
    /** 弹层：内容只在打开时渲染（由调用方按 open 给） */
    panel(user: PickerPopoverParts['propsPopover'], children: VNodeChild) {
      const { open, label, size } = read();
      const { popover } = parts();
      return (
        <div
          {...mergeAttrs<'div'>(
            {
              ...popover,
              sx: [anchoredPanelSx(size), popover.sx],
              'aria-label': label,
            },
            user,
            { ref: _toRef(panel), id, popover: 'auto', role: 'dialog', onToggle },
          )}
          data-state={open ? 'open' : 'closed'}
        >
          {children}
        </div>
      );
    },
  };
}

/** 弹层里是日历时：焦点进日历当前的那一格（已选或今天），不是“上个月”按钮 */
export function focusCalendar(panel: HTMLElement): void {
  const cell = panel.querySelector<HTMLElement>('[role="grid"] [tabindex="0"]');
  if (cell) cell.focus();
  else focusFirst(panel);
}

/** 弹层里的一个快捷选项（“今天”“最近 7 天”） */
export interface PickerPreset {
  /** 列表里的 key */
  key: string;
  /** 按钮上的文字 */
  label: string;
  /** 当前值就是它：按钮按下（aria-pressed） */
  active: boolean;
  /** 超出可选范围：不可用 */
  disabled?: boolean;
  /** 点了 */
  onPick: () => void;
}

/** 快捷选项按钮的部件属性：按下（当前值对应的那一项）与不可用（超出范围）由组件管理 */
export type PresetButtonProps = Omit<Partial<ButtonProps>, 'aria-pressed' | 'disabled'>;

/** 日历旁边的一列快捷选项（DatePicker、DateRangePicker 共用）：一组按钮，当前值对应的那一项按下 */
export function renderPickerPresets(
  parts: Readonly<Record<PickerPart, PartLayer>>,
  presets: readonly PickerPreset[],
  label: string,
  user?: PartProps<'div', 'role' | 'aria-label'>,
  propsPreset?: PresetButtonProps,
): VNodeChild {
  if (presets.length === 0) return null;
  return (
    <div
      {...mergeAttrs<'div'>(parts.presets, user, {
        role: 'group',
        'aria-label': label,
      })}
    >
      {presets.map((preset) => (
        <Button
          key={preset.key}
          {...mergePartProps<ButtonProps>(
            {
              ...parts.preset,
              size: 'sm',
              variant: preset.active ? 'soft' : 'ghost',
              tone: 'neutral',
            },
            propsPreset,
            { 'aria-pressed': preset.active, disabled: preset.disabled, onClick: preset.onPick },
          )}
        >
          {preset.label}
        </Button>
      ))}
    </div>
  );
}
