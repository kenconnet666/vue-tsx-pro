/**
 * 列标题上的两个小按钮：表头筛选（ColumnFilterButton，弹出勾选的值或关键字）与列菜单（ColumnMenuButton：排序、固定、移动、隐藏）。
 * DataTableView 在列定义写了 filter、或表格开了 columnMenu 时放进列标题；状态都在外层（DataTable），这里只管画与报告。
 * 部件见 columnHeaderActionsRecipe（createUi / Provider 的 components.ColumnHeaderActions 按它定制，两个按钮共用）。
 */
import { EllipsisVertical, Funnel } from '@lucide/icons';
import { ScrollArea } from '../layout/ScrollArea';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { watch, type VNodeChild } from 'vue';
import { Button, type ButtonProps } from '../base/Button';
import { IconButton, type IconButtonProps } from '../base/IconButton';
import { useLang, useTextMatcher } from '../config/context';
import { Checkbox, type CheckboxProps } from '../input/choice/Checkbox';
import { SearchField } from '../input/text/SearchField';
import { Separator } from '../layout/Separator';
import { Menu, MenuItem } from '../overlay/Menu';
import { Popover } from '../overlay/Popover';
import { plainText } from '../utils/data/text';
import { mergeAttrs, mergePartProps, type PartProps } from '../utils/props';
import type { ColumnFilterOption, ColumnStickies, SortState } from './columns';
import { useComponent } from '../config/components';

/** 选项多于这么多时，筛选里多一个搜索框 */
const SEARCH_THRESHOLD = 8;

/**
 * 列标题按钮的配方（ColumnFilterButton 与 ColumnMenuButton 共用）：部件 trigger（按钮）、panel（筛选面板）、
 * optionsScroll（可勾选的值外面的滚动区域）、options、option（一个可勾选的值）、footer、clear（“清除”按钮）。
 * 档位：active（这一列筛选着）
 */
export const columnHeaderActionsRecipe = css.recipe({
  name: 'ColumnHeaderActions',
  parts: ['trigger', 'panel', 'optionsScroll', 'options', 'option', 'footer', 'clear'],
  base: {
    // 比正文小一档，不撑高表头
    trigger: { flexShrink: 0, marginBlock: '-0.25em' },
    panel: { display: 'flex', flexDirection: 'column', gap: '_sm', minWidth: '12rem' },
    optionsScroll: { maxHeight: '16rem' },
    options: {
      display: 'flex',
      flexDirection: 'column',
      gap: '_xs',
      fontWeight: '_normal',
      color: '_text',
    },
    option: {},
    footer: { display: 'flex', justifyContent: 'flex-end' },
    clear: {},
  },
  variants: {
    active: { true: { trigger: { color: '_accentText' } }, false: {} },
  },
});

/** 列标题按钮的部件（createUi / Provider 的 components.ColumnHeaderActions.styles 按它定制） */
export type ColumnHeaderActionsPart = (typeof columnHeaderActionsRecipe.parts)[number];

/** 关键字筛选停手多久生效（ms） */
const KEYWORD_DELAY = 300;

/** 表头筛选按钮的属性 */
export interface ColumnFilterButtonProps {
  /** 列标题的文字：按钮的名称 */
  label: string;
  /** 可以勾选的值；关键字筛选时为 'text' */
  options: readonly ColumnFilterOption[] | 'text';
  /** 选中的值（关键字筛选时是 [关键字]） */
  values: readonly string[];
  /** 改了筛选 */
  onChange: (values: string[]) => void;
  /** 每一个可勾选的值的部件属性 */
  propsOption?: Partial<CheckboxProps>;
  /** 弹出面板里面那一层的部件属性 */
  propsPanel?: PartProps<'div'>;
  /** 面板底下“清除”那一行的部件属性 */
  propsFooter?: PartProps<'div'>;
  /** “清除”按钮的部件属性 */
  propsClear?: Partial<Omit<ButtonProps, 'disabled'>>;
  /** 按钮的部件属性 */
  propsTrigger?: Partial<IconButtonProps>;
}

/**
 * 表头筛选：漏斗按钮，弹出勾选的值（多时可以搜索）或关键字输入框；改了立即生效
 * @internal DataTable 列标题里的按钮，不进入口（列的 filter 配置打开它）
 */
export const ColumnFilterButton = _component(
  ({
    label,
    options,
    values,
    onChange,
    propsTrigger,
    propsOption,
    propsPanel,
    propsFooter,
    propsClear,
  }: ColumnFilterButtonProps) => {
    const lang = useLang();
    const matcher = useTextMatcher();
    const ui = useComponent(columnHeaderActionsRecipe, () => ({}));
    let search = _state('');
    // 关键字筛选：输入框里的是草稿，停手一会儿才生效（SearchField 的 onSearch；服务端筛选时不是每敲一个字发一次请求）
    const applied = () => (options === 'text' ? (values[0] ?? '') : '');
    let keyword = _state(applied());
    // 外面改了筛选（清除、恢复保存的视图）：草稿跟上
    watch(applied, (value) => {
      if (value !== keyword) keyword = value;
    });

    const shown = () => {
      if (options === 'text' || !search) return options === 'text' ? [] : options;
      const match = matcher();
      return options.filter((option) => match(plainText(option.label) ?? option.value, search));
    };

    function toggle(value: string, checked: boolean) {
      onChange(checked ? [...values, value] : values.filter((item) => item !== value));
    }

    function renderOptions(): VNodeChild {
      if (options === 'text')
        return (
          <SearchField
            _value={keyword}
            onSearch={(text: string) => onChange(text ? [text] : [])}
            delay={KEYWORD_DELAY}
            aria-label={lang.tableFilterSearch}
            placeholder={lang.tableFilterSearch}
            autofocus
            size="sm"
          />
        );
      const s = ui().parts;
      return (
        <>
          {options.length > SEARCH_THRESHOLD && (
            <SearchField
              _value={search}
              aria-label={lang.tableFilterSearch}
              placeholder={lang.tableFilterSearch}
              size="sm"
            />
          )}
          <ScrollArea
            {...s.optionsScroll}
            propsViewport={{ role: 'group', 'aria-label': label }}
            propsContent={s.options}
          >
            {shown().map((option) => (
              <Checkbox
                key={option.value}
                {...mergePartProps<CheckboxProps>(s.option, propsOption)}
                _checked={values.includes(option.value)}
                onUpdate:_checked={(checked: boolean) => toggle(option.value, checked)}
              >
                {option.label ?? option.value}
              </Checkbox>
            ))}
          </ScrollArea>
        </>
      );
    }

    return () => {
      const active = values.length > 0;
      const s = ui({ active }).parts;
      return (
        <Popover
          placement="bottom-end"
          aria-label={lang.tableFilterColumn(label, false)}
          trigger={(props) => (
            <IconButton
              {...mergePartProps<IconButtonProps>(
                {
                  icon: Funnel,
                  size: 'xs',
                  variant: 'ghost',
                  tone: 'neutral',
                  ...s.trigger,
                  'aria-label': lang.tableFilterColumn(label, active),
                },
                propsTrigger,
                props,
              )}
            />
          )}
        >
          <div {...mergeAttrs<'div'>(s.panel, propsPanel)}>
            {renderOptions()}
            <div {...mergeAttrs<'div'>(s.footer, propsFooter)}>
              <Button
                {...mergePartProps<ButtonProps>(
                  { size: 'sm', variant: 'ghost', ...s.clear },
                  propsClear,
                  { disabled: !active, onClick: () => onChange([]) },
                )}
              >
                {lang.tableFilterClear}
              </Button>
            </div>
          </div>
        </Popover>
      );
    };
  },
);

/** 列菜单里的一项操作 */
export interface ColumnMenuActions {
  /** 按这一列升序 */
  sortAscending: unknown;
  /** 按这一列降序 */
  sortDescending: unknown;
  /** 取消这一列的排序 */
  unsort: unknown;
  /** 固定在开头 */
  pinStart: unknown;
  /** 固定在结尾 */
  pinEnd: unknown;
  /** 取消固定 */
  unpin: unknown;
  /** 往前移一列 */
  moveBackward: unknown;
  /** 往后移一列 */
  moveForward: unknown;
  /** 隐藏这一列 */
  hide: unknown;
}

/** 列菜单按钮的属性 */
export interface ColumnMenuButtonProps {
  /** 列标题的文字：按钮的名称 */
  label: string;
  /** 可以排序：菜单里有升序、降序 */
  sortable: boolean;
  /** 这一列当前的排序 */
  sorted?: SortState['direction'];
  /** 这一列当前固定在哪一侧 */
  pinned?: keyof ColumnStickies;
  /** 能不能往前、往后移（已经在头上、尾上时不能） */
  canMove: { backward: boolean; forward: boolean };
  /** 能不能隐藏（只剩一列时不能） */
  canHide: boolean;
  /** 选了一项 */
  onAction: (action: keyof ColumnMenuActions) => void;
  /** 按钮的部件属性 */
  propsTrigger?: Partial<IconButtonProps>;
}

/**
 * 列菜单：⋮ 按钮，弹出排序、固定、移动、隐藏
 * @internal DataTable 列标题里的按钮，不进入口（columnMenu 打开它）
 */
export const ColumnMenuButton = _component(
  ({
    label,
    sortable,
    sorted,
    pinned,
    canMove,
    canHide,
    onAction,
    propsTrigger,
  }: ColumnMenuButtonProps) => {
    const lang = useLang();
    const ui = useComponent(columnHeaderActionsRecipe, () => ({}));
    return () => (
      <Menu
        placement="bottom-end"
        trigger={(props) => (
          <IconButton
            {...mergePartProps<IconButtonProps>(
              {
                icon: EllipsisVertical,
                size: 'xs',
                variant: 'ghost',
                tone: 'neutral',
                ...ui().parts.trigger,
                'aria-label': lang.tableColumnMenu(label),
              },
              propsTrigger,
              props,
            )}
          />
        )}
      >
        {sortable && (
          <>
            <MenuItem disabled={sorted === 'ascending'} onAction={() => onAction('sortAscending')}>
              {lang.tableSortAscending}
            </MenuItem>
            <MenuItem
              disabled={sorted === 'descending'}
              onAction={() => onAction('sortDescending')}
            >
              {lang.tableSortDescending}
            </MenuItem>
            {sorted && (
              <MenuItem onAction={() => onAction('unsort')}>{lang.tableSortClear}</MenuItem>
            )}
            <Separator decorative={false} />
          </>
        )}
        {pinned !== 'start' && (
          <MenuItem onAction={() => onAction('pinStart')}>{lang.tablePinStart}</MenuItem>
        )}
        {pinned !== 'end' && (
          <MenuItem onAction={() => onAction('pinEnd')}>{lang.tablePinEnd}</MenuItem>
        )}
        {pinned && <MenuItem onAction={() => onAction('unpin')}>{lang.tableUnpin}</MenuItem>}
        <Separator decorative={false} />
        <MenuItem disabled={!canMove.backward} onAction={() => onAction('moveBackward')}>
          {lang.tableMoveBackward}
        </MenuItem>
        <MenuItem disabled={!canMove.forward} onAction={() => onAction('moveForward')}>
          {lang.tableMoveForward}
        </MenuItem>
        <MenuItem disabled={!canHide} onAction={() => onAction('hide')}>
          {lang.tableHideColumn}
        </MenuItem>
      </Menu>
    );
  },
);
