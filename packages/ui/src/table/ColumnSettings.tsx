/**
 * 列设置：表格工具栏上的按钮，弹出全部的列——勾选显示哪些、拖动（或聚焦把手后用键盘）调整顺序，“重置”回到列定义。
 * 写回的 hidden、order 与 DataTable 的 hiddenColumns、columnOrder 是同一份，两边双向绑定同一个状态即可。
 *
 *   <ColumnSettings columns={columns} _hidden={hidden} _order={order} />
 *   <DataTable columns={columns} _hiddenColumns={hidden} _columnOrder={order} … />
 *
 * 只剩一列可见时不能再隐藏。部件见 columnSettingsRecipe（createUi / Provider 的 components.ColumnSettings 按它定制）；
 * 触发按钮、弹出层、列表、重置按钮是基础组件，用 propsTrigger、propsPanel、propsList、propsReset 改。
 */
import { Columns3 } from '@lucide/icons';
import { ScrollArea } from '../layout/ScrollArea';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { Button, type ButtonProps } from '../base/Button';
import { IconButton, type IconButtonProps } from '../base/IconButton';
import { useLang } from '../config/context';
import { Sortable, type SortableProps } from '../display/list/Sortable';
import { Checkbox, type CheckboxProps } from '../input/choice/Checkbox';
import { Popover, type PopoverProps } from '../overlay/Popover';
import { plainText } from '../utils/data/text';
import { mergeAttrs, mergePartProps, type PartProps } from '../utils/props';
import { arrangeColumns, type DataTableColumn } from './columns';
import { useComponent } from '../config/components';

/** ColumnSettings 的属性 */
export interface ColumnSettingsProps<T> {
  /** 全部的列（列定义的顺序） */
  columns: readonly DataTableColumn<T>[];
  /** 隐藏的列的 key：父级写 _hidden={x}，与 DataTable 的 hiddenColumns 绑同一个状态 */
  _hidden?: string[];
  /** 列的顺序：父级写 _order={x}，与 DataTable 的 columnOrder 绑同一个状态 */
  _order?: string[];
  /** 点了“重置”：显示与顺序回到列定义；要连列宽、固定一起还原时在这里清掉 */
  onReset?: () => void;
  /** 显示与顺序之外还有别的列设置改过（固定、列宽，由 onReset 还原）：这时“重置”也可用 */
  changed?: boolean;
  /** 触发按钮的部件属性 */
  propsTrigger?: Partial<IconButtonProps>;
  /** 弹出层（Popover）的部件属性 */
  propsPanel?: Partial<PopoverProps>;
  /** 列表（Sortable）的部件属性 */
  propsList?: Partial<SortableProps<DataTableColumn<T>>>;
  /** 每一列的勾选框（显示 / 隐藏）的部件属性；勾选与不可用由组件管理 */
  propsCheckbox?: Omit<Partial<CheckboxProps>, 'disabled'>;
  /** “重置”按钮的部件属性 */
  propsReset?: Omit<Partial<ButtonProps>, 'disabled'>;
  /** 面板顶上标题和“重置”那一行的部件属性 */
  propsHeader?: PartProps<'div'>;
  /** 面板标题的部件属性 */
  propsTitle?: PartProps<'span'>;
}

/**
 * 列设置的配方：部件 panel（弹出层里的内容）、header（标题与“重置”那一行）、title、
 * list（列表外面的滚动区域）
 */
export const columnSettingsRecipe = css.recipe({
  name: 'ColumnSettings',
  parts: ['trigger', 'panel', 'header', 'title', 'reset', 'list'],
  base: {
    panel: { display: 'flex', flexDirection: 'column', gap: '_sm', minWidth: '14rem' },
    header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '_md' },
    title: { fontWeight: '_medium', fontSize: '_sm' },
    list: { maxHeight: '20rem' },
  },
});

/** 列设置的部件（createUi / Provider 的 components.ColumnSettings.styles 按它定制） */
export type ColumnSettingsPart = (typeof columnSettingsRecipe.parts)[number];

/** 列设置：勾选显示、拖动排序、重置 */
export const ColumnSettings = _component(
  <T,>({
    columns,
    _hidden: hidden = _bindable<string[]>([]),
    _order: order = _bindable<string[]>([]),
    onReset,
    changed = false,
    propsTrigger,
    propsPanel,
    propsList,
    propsCheckbox,
    propsReset,
    propsHeader,
    propsTitle,
  }: ColumnSettingsProps<T>) => {
    const lang = useLang();
    const ui = useComponent(columnSettingsRecipe, () => ({}));
    const labelOf = (column: DataTableColumn<T>) => plainText(column.header) ?? column.key;
    // 按当前顺序列出（固定列照常在两头）
    const arranged = () => arrangeColumns(columns, order, undefined);
    // 只数现有的列：记下来的设置里可能还留着已经删掉的列
    const visibleCount = () => columns.filter((column) => !hidden.includes(column.key)).length;

    function toggle(key: string, visible: boolean) {
      hidden = visible ? hidden.filter((item) => item !== key) : [...hidden, key];
    }

    function reset() {
      hidden = [];
      order = [];
      onReset?.();
    }

    return () => {
      const s = ui().parts;
      return (
        <Popover
          {...mergePartProps<Partial<PopoverProps>>(
            { placement: 'bottom-end', 'aria-label': lang.tableColumnSettings },
            propsPanel,
          )}
          trigger={(props) => (
            <IconButton
              {...mergePartProps<IconButtonProps>(
                {
                  ...s.trigger,
                  icon: Columns3,
                  variant: 'ghost',
                  tone: 'neutral',
                  'aria-label': lang.tableColumnSettings,
                },
                propsTrigger,
                props,
              )}
            />
          )}
        >
          <div {...mergeAttrs<'div'>(s.panel)}>
            <div {...mergeAttrs<'div'>(s.header, propsHeader)}>
              <span {...mergeAttrs<'span'>(s.title, propsTitle)}>{lang.tableColumnSettings}</span>
              <Button
                {...mergePartProps<ButtonProps>(
                  { ...s.reset, size: 'sm', variant: 'ghost' },
                  propsReset,
                  {
                    disabled: hidden.length === 0 && order.length === 0 && !changed,
                    onClick: reset,
                  },
                )}
              >
                {lang.tableColumnSettingsReset}
              </Button>
            </div>
            <ScrollArea {...s.list}>
              <Sortable
                {...mergePartProps<Partial<SortableProps<DataTableColumn<T>>>>(
                  { 'aria-label': lang.tableColumnSettings },
                  propsList,
                )}
                _items={arranged()}
                onUpdate:_items={(next: DataTableColumn<T>[]) =>
                  (order = next.map((column) => column.key))
                }
                getKey={(column) => column.key}
                getLabel={labelOf}
              >
                {(column) => {
                  const visible = !hidden.includes(column.key);
                  return (
                    <Checkbox
                      {...mergePartProps<CheckboxProps>({}, propsCheckbox, {
                        // 只剩这一列可见时不能再隐藏
                        disabled: visible && visibleCount() <= 1,
                      })}
                      _checked={visible}
                      onUpdate:_checked={(checked: boolean) => toggle(column.key, checked)}
                    >
                      {labelOf(column)}
                    </Checkbox>
                  );
                }}
              </Sortable>
            </ScrollArea>
          </div>
        </Popover>
      );
    };
  },
);
