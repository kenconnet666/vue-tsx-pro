/**
 * 拖动把手（button）：可拖动排序的列表、看板卡片、表格行、图片墙前面那个握把。按下拖动，或聚焦后用键盘拿起、移动、放下。
 *
 *   const sortable = useSortable({ … });
 *   <DragHandle label={lang.sortableHandle(item.title)} {...sortable.handleProps(item.id)} />
 *
 * 只管外观与按钮本身：握把图标、抓手光标、悬停底色、按下时不滚动页面（touch-action: none），不出波纹；
 * 拖动、键盘、读屏播报由 useSortable 给的 handleProps 接上（aria-pressed、aria-describedby、指针与键盘事件）。
 * label 是读屏念的名称，写“移动 某某”（语言包的 sortableHandle）。大小跟着所在的字号，各处要更大的点击区域时用 sx 给宽高。
 * 部件见 dragHandleRecipe（createUi / Provider 的 components.DragHandle 按它定制：Sortable、KanbanBoard、
 * DataTable、Upload 的把手一起变）。
 */
import { GripVertical } from '@lucide/icons';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { useComponent } from '../config/components';
import { mergePartProps } from '../utils/props';
import { ButtonBase, type ButtonBaseProps } from './ButtonBase';
import { Icon, type IconData, type IconProps } from './Icon';

/** 名称与波纹由组件管理 */
export type DragHandleManaged = 'aria-label' | 'ripple';

/** 未声明的属性落到 ButtonBase（button）上：useSortable 的 handleProps 直接展开在这里 */
export interface DragHandleProps extends Omit<ButtonBaseProps, DragHandleManaged | 'children'> {
  /** 读屏念的名称：“移动 某某” */
  label: string;
  /** 图标，默认竖排的握把（GripVertical） */
  icon?: IconData;
  /** 图标的部件属性 */
  propsIcon?: Partial<IconProps>;
}

/** 拖动把手的配方：部件 root（按钮）、icon（握把图标，Icon 有自己的标记，只给样式） */
export const dragHandleRecipe = css.recipe({
  name: 'DragHandle',
  parts: ['root', 'icon'],
  base: {
    root: {
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
      borderRadius: '_sm',
      backgroundColor: { default: 'transparent', _hover: '_fillHover' },
      color: { default: '_textMuted', _hover: '_text' },
      cursor: { default: 'grab', _active: 'grabbing', _disabled: 'not-allowed' },
      opacity: { default: null, _disabled: '_disabled' },
      // 触摸拖动时不滚动页面（列表的其余部分照常滚）
      touchAction: 'none',
    },
    icon: {},
  },
});

/** 拖动把手的部件（createUi / Provider 的 components.DragHandle.styles 按它定制） */
export type DragHandlePart = (typeof dragHandleRecipe.parts)[number];

/** 拖动把手：握把图标的按钮，拖动与键盘由 useSortable 的 handleProps 接上 */
export const DragHandle = _component(
  ({ label, icon = GripVertical, propsIcon, ...rest }: DragHandleProps) => {
    const ui = useComponent(dragHandleRecipe, () => ({}));
    return () => {
      const s = ui().parts;
      return (
        <ButtonBase
          {...mergePartProps<ButtonBaseProps>(s.root, rest, { 'aria-label': label, ripple: false })}
        >
          <Icon {...mergePartProps<IconProps>({ icon, sx: s.icon.sx }, propsIcon)} />
        </ButtonBase>
      );
    };
  },
);
