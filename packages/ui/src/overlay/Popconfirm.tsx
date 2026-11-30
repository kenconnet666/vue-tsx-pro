/**
 * 气泡确认（role="alertdialog"）：在触发按钮旁边问一句再执行，比确认对话框轻（删除一行、撤回、移出成员）。
 * 建在 Popover 上：点击外部、Esc 等于取消，关闭后焦点回到触发器；打开时焦点落在“取消”上，误按 Enter 不会执行。
 *
 *   <Popconfirm
 *     title="删除这条记录？"
 *     description="删除后无法恢复"
 *     tone="danger"
 *     confirmText="删除"
 *     onConfirm={() => api.remove(row.id)}
 *     trigger={(props) => <IconButton {...props} icon={Trash2} aria-label="删除" />}
 *   />
 *
 * onConfirm 返回 Promise 时确认按钮加载中，完成后关闭；返回 false（或 resolve 成 false）、失败时保持打开，由调用方提示原因。
 * 后果严重、要多写几句说明或填理由的操作用 AlertDialog / useConfirm。
 * 部件：Root（Popover 的弹出层）、Icon、Title、Description、Footer（Flex）、Cancel、Confirm（Button）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { useId, watch, type VNodeChild } from 'vue';
import { Button, type ButtonProps } from '../base/Button';
import { Icon, type IconData, type IconProps } from '../base/Icon';
import { useLang } from '../config/context';
import { Flex, type FlexProps } from '../layout/Flex';
import { openSetter } from '../utils/dom/open-change';
import { hasContent, mergeAttrs, mergePartProps, type PartProps } from '../utils/props';
import { statusIcons, type StatusTone } from '../utils/style/tone-styles';
import { toneStyles } from '../utils/style/typography';
import { Popover, type PopoverProps } from './Popover';
import { useComponent } from '../config/components';
import { variantOf } from '../utils/style/styles';
import type { FloatingPlacement } from '../utils/dom/floating';

/** Popconfirm 的选项：可以在 createUi / Provider 的 components.Popconfirm.defaults 里统一设置 */
export interface PopconfirmOptions {
  /**
   * 弹出位置
   * @default 'top'
   */
  placement?: FloatingPlacement;
  /**
   * 确认按钮与图标的色调；删除这类破坏性操作用 danger
   * @default 'warning'
   */
  tone?: StatusTone;
}

/** 未声明的属性落到弹出层的 div 上；位置、箭头、触发器同 Popover */
export interface PopconfirmProps
  extends Omit<PopoverProps, 'role' | 'children' | 'title' | 'placement'>, PopconfirmOptions {
  /** 图标、问题和说明那一块的部件属性 */
  propsBody?: PartProps<'div'>;
  /** 问题，同时是弹出层的无障碍名称 */
  title: VNodeChild;
  /** 补充说明（aria-describedby） */
  description?: VNodeChild;
  /** 图标；不写时按色调选，false 不显示 */
  icon?: IconData | false;
  /** 确认：返回 Promise 时等它完成再关闭；返回 false、失败时保持打开 */
  onConfirm: () => unknown;
  /** 取消（含 Esc、点击外部） */
  onCancel?: () => void;
  /** 确认按钮的文字，默认取语言包（确定） */
  confirmText?: VNodeChild;
  /** 取消按钮的文字，默认取语言包（取消） */
  cancelText?: VNodeChild;
  /** 图标的部件属性 */
  propsIcon?: Partial<IconProps>;
  /** 标题的部件属性 */
  propsTitle?: PartProps<'div', 'id'>;
  /** 说明的部件属性 */
  propsDescription?: PartProps<'div', 'id'>;
  /** 按钮行的部件属性 */
  propsFooter?: Partial<FlexProps>;
  /** 确认按钮的部件属性 */
  propsConfirm?: Omit<Partial<ButtonProps>, 'loading'>;
  /** 取消按钮的部件属性 */
  propsCancel?: Omit<Partial<ButtonProps>, 'autofocus' | 'disabled'>;
}

/**
 * 气泡确认的配方：部件 body（图标、问题、说明那一块）、icon、title、description、footer（按钮行）、cancel、confirm；档位：色调（图标的颜色）。
 * 弹出层本身跟着弹出框的定制，按钮跟着按钮的
 */
export const popconfirmRecipe = css.recipe({
  name: 'Popconfirm',
  parts: ['body', 'icon', 'title', 'description', 'footer', 'cancel', 'confirm'],
  base: {
    body: {
      display: 'grid',
      gridTemplateColumns: 'auto minmax(0, 1fr)',
      columnGap: '_sm',
      rowGap: '_xs',
      maxWidth: '20rem',
    },
    icon: { gridRow: 'span 2', marginBlockStart: '0.15em' },
    title: { gridColumn: '2', fontWeight: '_medium', lineHeight: '_tight' },
    description: { gridColumn: '2', color: '_textMuted', fontSize: '_sm' },
    footer: { gridColumn: '1 / -1', marginBlockStart: '_sm' },
  },
  variants: {
    tone: variantOf(toneStyles, 'icon'),
  },
});

/** 气泡确认的部件（createUi / Provider 的 components.Popconfirm.styles 按它定制） */
export type PopconfirmPart = (typeof popconfirmRecipe.parts)[number];

/** 气泡确认：Popover + 问题 + 取消 / 确认 */
export const Popconfirm = _component(
  ({
    _open: open = _bindable(false),
    onOpenChange,
    placement,
    trigger,
    title,
    description,
    tone,
    icon,
    onConfirm,
    onCancel,
    confirmText,
    cancelText,
    propsIcon,
    propsTitle,
    propsDescription,
    propsFooter,
    propsConfirm,
    propsCancel,
    propsBody,
    ...rest
  }: PopconfirmProps) => {
    const lang = useLang();
    const id = useId();
    const ui = useComponent(popconfirmRecipe, () => ({ placement, tone }), {
      placement: 'top',
      tone: 'warning',
    });
    const titleId = `${id}-title`;
    const descriptionId = `${id}-description`;
    let pending = _state(false);
    const setOpen = openSetter(
      () => open,
      (next) => (open = next),
      () => onOpenChange,
    );
    // 确认后关闭的不算取消；Esc、点击外部、取消按钮关闭的都是取消
    let confirmed = false;
    watch(
      () => open,
      (now) => {
        if (now) confirmed = false;
        // 等确认的时候被 Esc、点外面关掉：操作还在进行，结果出来之前不算取消
        else if (!confirmed && !pending) onCancel?.();
      },
    );

    async function confirm() {
      if (pending) return;
      pending = true;
      let done = false;
      try {
        done = (await onConfirm()) !== false;
      } catch (error) {
        // 调用方负责提示失败原因；这里只保持打开，并留下记录
        console.error('Popconfirm 的 onConfirm 失败，保持打开', error);
      } finally {
        pending = false;
      }
      if (!done) {
        // 没确认成，弹层又已经在等的时候关掉了：这时才算取消
        if (!open) onCancel?.();
        return;
      }
      confirmed = true;
      setOpen(false, 'confirm');
    }

    return () => {
      const {
        options: { placement, tone },
        parts: s,
      } = ui();
      const shownIcon = icon === false ? undefined : (icon ?? statusIcons[tone]);
      return (
        <Popover
          {...mergePartProps<Partial<PopoverProps>>(
            {
              'aria-labelledby': titleId,
              'aria-describedby': hasContent(description) ? descriptionId : undefined,
            },
            rest,
            { placement, role: 'alertdialog' },
          )}
          trigger={trigger}
          _open={open}
          onOpenChange={onOpenChange}
        >
          <div {...mergeAttrs<'div'>(s.body, propsBody)}>
            {shownIcon && (
              <Icon {...mergePartProps<IconProps>({ ...s.icon, icon: shownIcon }, propsIcon)} />
            )}
            <div {...mergeAttrs<'div'>(s.title, propsTitle, { id: titleId })}>{title}</div>
            {hasContent(description) && (
              <div
                {...mergeAttrs<'div'>(s.description, propsDescription, {
                  id: descriptionId,
                })}
              >
                {description}
              </div>
            )}
            <Flex
              {...mergePartProps<FlexProps>(
                { ...s.footer, justify: 'end', gap: 'sm' },
                propsFooter,
              )}
            >
              <Button
                {...mergePartProps<ButtonProps>(
                  { ...s.cancel, size: 'sm', variant: 'soft', tone: 'neutral' },
                  propsCancel,
                  // 打开时焦点落在取消上：误按 Enter 不会执行
                  {
                    autofocus: true,
                    disabled: pending,
                    onClick: (event: MouseEvent) => setOpen(false, 'close', event),
                  },
                )}
              >
                {cancelText ?? lang.cancel}
              </Button>
              <Button
                {...mergePartProps<ButtonProps>({ ...s.confirm, size: 'sm', tone }, propsConfirm, {
                  loading: pending,
                  onClick: () => void confirm(),
                })}
              >
                {confirmText ?? lang.confirm}
              </Button>
            </Flex>
          </div>
        </Popover>
      );
    };
  },
);
