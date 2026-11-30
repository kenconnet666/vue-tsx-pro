/**
 * 原地编辑：平时是一段文字，点一下（或聚焦后按 Enter、F2）就地变成输入框，回车保存、Esc 取消。标题、备注、
 * 属性面板里的一个值，不必为改一个字弹出对话框。参考 Atlassian 的 InlineEdit、GitHub 改 issue 标题。
 *
 *   <InlineEdit _value={task.title} aria-label="任务标题" />
 *   <InlineEdit _value={note} multiline placeholder="添加备注" onSave={(next) => api.saveNote(next)} />
 *
 * - 保存：单行时 Enter，多行（multiline）时 Ctrl / ⌘ + Enter；失去焦点时默认也保存（submitOnBlur 为 false 时是取消）。
 * - onSave 可以返回 Promise：等待时输入框旁边转圈、不能再改；返回或 reject 一段文字时留在编辑状态，下面写出原因，
 *   值不改；成功后才写回 _value（父级双向绑定）。没写 onSave 时直接写回。
 * - 没有改动时保存等于取消，不调用 onSave。保存、取消后焦点回到文字上。
 * - 文字是一个按钮（读屏念“名称，当前值”，空着时念占位文字），右边一支笔（悬停、聚焦时出现）。
 * 部件见 inlineEditRecipe（createUi / Provider 的 components.InlineEdit 按它定制）。
 */
import { PencilLine } from '@lucide/icons';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { nextTick, useId, type VNodeChild } from 'vue';
import { ButtonBase, type ButtonBaseProps } from '../../base/ButtonBase';
import { Icon, type IconProps } from '../../base/Icon';
import { Spinner } from '../../base/Spinner';
import { useComponent } from '../../config/components';
import { useFieldControl } from '../../form/Field';
import { toElement } from '../../utils/dom/element';
import { isComposingKey } from '../../utils/dom/hotkeys';
import { mergeAttrs, mergePartProps, type PartProps } from '../../utils/props';
import { variantOf } from '../../utils/style/styles';
import { fontSizeStyles, type TextSize } from '../../utils/style/typography';
import { TextField, type TextFieldProps } from './TextField';
import { Textarea, type TextareaProps } from './Textarea';

/** InlineEdit 的选项：可以在 createUi / Provider 的 components.InlineEdit.defaults 里统一设置 */
export interface InlineEditOptions {
  /**
   * 失去焦点时保存；false 时失去焦点等于取消
   * @default true
   */
  submitOnBlur?: boolean;
}

/** 名称由组件管理（写在 aria-label 上） */
export type InlineEditManaged = 'role';

/** 未声明的属性落到外层 div 上；aria-label 是这个值的名称（读屏念“名称，当前值”） */
export interface InlineEditProps extends PartProps<'div', InlineEditManaged>, InlineEditOptions {
  /** 值：父级写 _value={x} 双向绑定；保存成功后才写回 */
  _value?: string;
  /** 空着时显示的文字，也是输入框的占位文字 */
  placeholder?: string;
  /** 多行：编辑时是 Textarea，Ctrl / ⌘ + Enter 保存 */
  multiline?: boolean;
  /** 不可用：只显示文字，不能编辑 */
  disabled?: boolean;
  /** 字号档位；不写时继承上下文字号 */
  size?: TextSize;
  /**
   * 保存：返回 Promise 时等它；返回或 reject 一段文字时留在编辑状态并写出原因。
   * 没写时直接写回 _value
   */
  onSave?: (next: string) => void | string | Promise<void | string>;
  /** 显示时怎么画值；不写时是原文（空着时是占位文字） */
  renderValue?: (value: string) => VNodeChild;
  /** 显示的那个按钮的部件属性 */
  propsView?: Partial<Omit<ButtonBaseProps, 'aria-label' | 'disabled'>>;
  /** 笔的图标的部件属性 */
  propsIcon?: Partial<IconProps>;
  /** 单行时输入框（TextField）的部件属性 */
  propsField?: Partial<TextFieldProps>;
  /** 多行时输入框（Textarea）的部件属性 */
  propsTextarea?: Partial<TextareaProps>;
  /** 保存失败的原因的部件属性 */
  propsError?: PartProps<'div', 'id' | 'role'>;
}

/**
 * 原地编辑的配方：部件 root、view（显示的按钮）、placeholder（空着时的文字）、icon（笔）、editor（编辑时外面那层）、
 * error（保存失败的原因）；档位 size。输入框是 TextField / Textarea（有自己的标记），只给它们样式
 */
export const inlineEditRecipe = css.recipe({
  name: 'InlineEdit',
  parts: ['root', 'view', 'placeholder', 'icon', 'editor', 'error'],
  base: {
    root: { display: 'flex', flexDirection: 'column', gap: '_xxs', minWidth: 0 },
    // 和输入框一样的内边距与高度：切换时文字不跳
    view: {
      display: 'flex',
      alignItems: 'center',
      gap: '_xs',
      width: '_full',
      minHeight: '_sizes.control',
      paddingInline: '_md',
      borderRadius: '_md',
      textAlign: 'start',
      whiteSpace: 'pre-wrap',
      overflowWrap: 'anywhere',
      backgroundColor: { default: 'transparent', _hover: '_fillHover' },
      cursor: { default: 'text', _disabled: 'default' },
    },
    placeholder: { color: '_textPlaceholder' },
    icon: {
      flexShrink: 0,
      marginInlineStart: 'auto',
      color: '_textMuted',
      opacity: { default: 0, ':is(:hover, :focus-visible) > &': 1 },
    },
    editor: { display: 'flex', alignItems: 'flex-start', gap: '_xs', minWidth: 0 },
    error: { color: '_dangerText', fontSize: '_sm' },
  },
  variants: { size: variantOf(fontSizeStyles, 'root') },
});

/** 原地编辑的部件（createUi / Provider 的 components.InlineEdit.styles 按它定制） */
export type InlineEditPart = (typeof inlineEditRecipe.parts)[number];

/** 原地编辑：文字点一下变成输入框，回车保存、Esc 取消 */
export const InlineEdit = _component(
  ({
    _value: value = _bindable(''),
    placeholder,
    multiline = false,
    disabled,
    size,
    submitOnBlur,
    onSave,
    renderValue,
    'aria-label': label,
    propsView,
    propsIcon,
    propsField,
    propsTextarea,
    propsError,
    ...rest
  }: InlineEditProps) => {
    const ui = useComponent(inlineEditRecipe, () => ({ submitOnBlur }), { submitOnBlur: true });
    const control = useFieldControl(() => ({ disabled }));
    const errorId = useId();
    let editing = _state(false);
    let draft = _state('');
    let pending = _state(false);
    let error = _state<string | null>(null);
    let view = _state.raw<HTMLElement | null>(null);
    let input = _state.raw<HTMLElement | null>(null);

    async function start() {
      if (control().disabled || editing) return;
      draft = value;
      error = null;
      editing = true;
      await nextTick();
      const field = input?.querySelector?.('input, textarea') ?? input;
      (field as HTMLInputElement | null)?.focus();
      (field as HTMLInputElement | null)?.select?.();
    }

    async function finish() {
      editing = false;
      error = null;
      await nextTick();
      view?.focus();
    }

    async function submit() {
      if (pending) return;
      if (draft === value) return finish();
      if (!onSave) {
        value = draft;
        return finish();
      }
      pending = true;
      try {
        const result = await onSave(draft);
        if (typeof result === 'string' && result) {
          error = result;
          return;
        }
        value = draft;
        await finish();
      } catch (reason) {
        error =
          typeof reason === 'string'
            ? reason
            : reason instanceof Error
              ? reason.message
              : String(reason);
      } finally {
        pending = false;
      }
    }

    function onKeydown(event: KeyboardEvent) {
      if (isComposingKey(event)) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        void finish();
      } else if (event.key === 'Enter' && (!multiline || event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        void submit();
      }
    }

    function onFocusout(event: FocusEvent) {
      // 焦点还在编辑区里（转圈、错误信息）时不算离开
      const next = event.relatedTarget as Node | null;
      if (next && (event.currentTarget as Node).contains(next)) return;
      // 已经保存或取消：编辑区被移除时 Chrome 还会发一次 focusout，不能再把草稿存下
      if (!editing || pending) return;
      if (ui().options.submitOnBlur) void submit();
      else void finish();
    }

    return () => {
      const s = ui({ size }).parts;
      const state = control();
      const shared = {
        _value: draft,
        'onUpdate:_value': (next: string) => (draft = next),
        placeholder,
        disabled: pending,
        invalid: error != null,
        'aria-label': label,
        'aria-describedby': error != null ? errorId : undefined,
        onKeydown,
      };
      return (
        <div {...mergeAttrs<'div'>(s.root, rest)}>
          {editing ? (
            <div {...mergeAttrs<'div'>(s.editor, { ref: _toRef(input), onFocusout })}>
              {multiline ? (
                <Textarea
                  {...mergePartProps<TextareaProps>(shared as TextareaProps, propsTextarea)}
                />
              ) : (
                <TextField
                  {...mergePartProps<TextFieldProps>(shared as TextFieldProps, propsField)}
                />
              )}
              {pending && <Spinner />}
            </div>
          ) : (
            <ButtonBase
              {...mergePartProps<ButtonBaseProps>({ ...s.view, ripple: false }, propsView, {
                // ButtonBase 是组件：ref 拿到的是实例，取它的元素
                ref: (element: unknown) => (view = toElement(element)),
                disabled: state.disabled,
                'aria-label': label ? `${label}，${value || placeholder || ''}` : undefined,
                onClick: () => void start(),
                onKeydown: (event: KeyboardEvent) => {
                  if (event.key === 'F2') void start();
                },
              })}
            >
              {value ? (
                (renderValue?.(value) ?? value)
              ) : (
                <span {...mergeAttrs<'span'>(s.placeholder)}>{placeholder}</span>
              )}
              {!state.disabled && (
                <Icon
                  {...mergePartProps<IconProps>({ icon: PencilLine, sx: s.icon.sx }, propsIcon)}
                />
              )}
            </ButtonBase>
          )}
          {editing && error != null && (
            <div {...mergeAttrs<'div'>(s.error, propsError, { id: errorId, role: 'alert' })}>
              {error}
            </div>
          )}
        </div>
      );
    };
  },
);
