/**
 * 选项弹出层（div popover="auto"）：Select、Combobox、TagsInput 共用。锚定的浮层面板、浮层滚动条，
 * 里面是虚拟滚动的选项列表（ListboxView，滚动容器就是这里的 ScrollArea 视口）。
 *
 *   const { onToggle } = useAnchoredPopover(…, panel, …);
 *   <ListPopover panelRef={_toRef(panel)} onToggle={onToggle} size={size} label={…}
 *     listbox={{ list, id, empty, renderOption }} propsListbox={propsListbox} onPick={pick} />
 *
 * 开关与定位由父组件的 useAnchoredPopover 管（它要拿到面板元素）；这里只负责渲染。
 * 弹层渲染在顶层、不是输入框外壳的后代，不继承外壳的字号：按同一个 size 设置。
 * 部件见 listPopoverRecipe（createUi / Provider 的 components.ListPopover 按它定制：Select、Combobox、TagsInput、
 * Cascader、TreeSelect、Mentions 的弹层面板一起变）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { Ref, VNodeChild } from 'vue';
import { ScrollArea } from '../../layout/ScrollArea';
import { anchoredPanelSx, floatingStyles } from '../../utils/dom/floating';
import { toElement } from '../../utils/dom/element';
import { hasContent, mergeAttrs, mergePartProps, type PartProps } from '../../utils/props';
import type { TextSize } from '../../utils/style/typography';
import { ListboxView, type ListboxViewProps } from './Listbox';
import { useComponent } from '../../config/components';

/** 弹层的属性由组件管理 */
export type ListPopoverManaged = 'popover';

/** ListPopover 的属性 */
export interface ListPopoverProps<T> {
  /** 面板元素（父组件里 _toRef(panel)）：交给 useAnchoredPopover 定位 */
  panelRef: Ref<HTMLElement | null>;
  /** 面板的 toggle 事件：交给 useAnchoredPopover，同步开关状态 */
  onToggle: (event: ToggleEvent) => void;
  /** 字号档位：同输入框外壳 */
  size?: TextSize;
  /** 列表的名称：外部标签的 id（有它时优先） */
  labelledBy?: string;
  /** 列表的名称：没有外部标签时用这段文字（aria-label） */
  label?: string;
  /** 加载中：列表换成骨架行；'more'（远程分页取下一页）时骨架接在末尾 */
  loading?: boolean | 'more';
  /** 点选了一项 */
  onPick?: (value: string) => void;
  /** 列表的组件自己给的属性（list、id、渲染方式…），使用方的 propsListbox 可以覆盖 */
  listbox: ListboxViewProps<T>;
  /** 列表上方、不随列表滚动的内容（Select 的搜索框） */
  header?: VNodeChild;
  /** 使用方给列表的部件属性 */
  propsListbox?: Omit<
    Partial<ListboxViewProps<T>>,
    'aria-label' | 'aria-labelledby' | 'id' | 'loading' | 'scroller'
  >;
  /** 使用方给弹层面板的部件属性 */
  propsPopover?: PartProps<'div', ListPopoverManaged>;
  /** 使用方给列表上方那一栏的部件属性 */
  propsHeader?: PartProps<'div'>;
}

/**
 * 选项弹层的配方：部件 panel（弹层面板）、header（列表上方不滚动的一栏）、scrollArea（滚动区域）。
 * Cascader、TreeSelect 的弹层也取它的 panel、header（只取样式，标记是它们自己的）
 */
export const listPopoverRecipe = css.recipe({
  name: 'ListPopover',
  parts: ['panel', 'header', 'scrollArea'],
  base: {
    panel: [floatingStyles.scrollPanel, { maxWidth: 'calc(100vw - 2em)' }],
    header: {
      flexShrink: 0,
      padding: '_xs',
      borderBlockEndWidth: '_xs',
      borderBlockEndStyle: 'solid',
      borderBlockEndColor: '_borderMuted',
    },
    scrollArea: [floatingStyles.scrollArea],
  },
});

/** 选项弹层的部件（createUi / Provider 的 components.ListPopover.styles 按它定制） */
export type ListPopoverPart = (typeof listPopoverRecipe.parts)[number];

/**
 * 选项弹出层：锚定的面板、浮层滚动条与选项列表
 * @internal Select、Combobox 共用的弹出层，不进入口（定制走 components.ListPopover）
 */
export const ListPopover = _component(
  <T,>({
    panelRef,
    onToggle,
    size,
    labelledBy,
    label,
    loading,
    onPick,
    listbox,
    header,
    propsListbox,
    propsPopover,
    propsHeader,
  }: ListPopoverProps<T>) => {
    let scroller = _state.raw<HTMLElement | null>(null);
    const ui = useComponent(listPopoverRecipe, () => ({}));
    return () => {
      const s = ui().parts;
      return (
        <div
          {...mergeAttrs<'div'>(
            // 字号与最小宽度跟着输入框（anchoredPanelSx），排在配方前面：定制盖得住
            { ...s.panel, sx: [anchoredPanelSx(size), s.panel.sx] },
            propsPopover,
            { ref: panelRef, popover: 'auto', onToggle },
          )}
        >
          {/* 使用方常写 cond && <…/>：false 同 undefined，不渲染带分隔线的空头部 */}
          {hasContent(header) && <div {...mergeAttrs<'div'>(s.header, propsHeader)}>{header}</div>}
          {/* 滚动区域是 ScrollArea（有自己的标记）：只给样式 */}
          <ScrollArea
            focusable={false}
            sx={s.scrollArea.sx}
            propsViewport={{ ref: (element: unknown) => (scroller = toElement(element)) }}
          >
            <ListboxView
              {...mergePartProps<ListboxViewProps<T>>(listbox, propsListbox, {
                id: listbox.id,
                // 这里的 ScrollArea 视口是滚动容器：选项虚拟滚动
                scroller,
                loading,
                'aria-labelledby': labelledBy,
                'aria-label': labelledBy ? undefined : label,
                onPick,
              })}
            />
          </ScrollArea>
        </div>
      );
    };
  },
);
