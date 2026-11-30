/**
 * 人员与组织选择面板：左边按组织架构一层层找（面包屑回到上层），或搜索、看角色与最近选过的，勾选；右边是已选的，可以移除、清空。
 * PeoplePicker 把它放进对话框；也可以直接放在页面、抽屉里。数据见 people.ts（source）。
 *
 *   <PeoplePickerPanel source={source} _value={members} types={['user', 'department']} recentKey="project-members" />
 *
 * - 部门的“下级”进到下一层（不能选部门时点整行也是进去），面包屑点哪一级回到哪一级。
 * - 搜索框有字时列表换成搜索结果（输入停下 300 ms 再搜，只采用最后一次），清空回到原来的页。
 * - types 决定能勾哪几种；max 限制个数，1 时勾一个就换掉原来的。勾过的记进“最近”（recentKey，存在浏览器里，最多 20 个）。
 * - 多选时列表上方有“全选”，只管这一页能勾的。
 *
 * 读屏：左右两个列表各有名称；每行的勾选框以名字为名；“下级”按钮的名称是“下级：某部门”，进去后焦点落到列表上。
 * 部件：Root（div）、Browse（左边）、Selected（右边）。
 */
import { Building, BriefcaseBusiness, ChevronRight, X } from '@lucide/icons';
import { ScrollArea } from '../../layout/ScrollArea';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { surfaceStyles } from '../../utils/style/styles';
import { nextTick, ref, watch, type Ref, type VNodeChild } from 'vue';
import { Button, type ButtonProps } from '../../base/Button';
import { Icon } from '../../base/Icon';
import { IconButton, type IconButtonProps } from '../../base/IconButton';
import { Spinner } from '../../base/Spinner';
import { Small, Strong } from '../../base/Text';
import { useLang } from '../../config/context';
import { Avatar, type AvatarProps } from '../../display/media/Avatar';
import { ItemList, ItemListItem } from '../../display/list/ItemList';
import { Breadcrumbs } from '../../navigation/Breadcrumbs';
import { usePersistentState } from '../../utils/dom/storage';
import { mergeAttrs, mergePartProps, type PartProps } from '../../utils/props';
import { useRequest } from '../../utils/request/use-request';
import { Checkbox, type CheckboxProps } from '../choice/Checkbox';
import {
  peopleKey,
  toPeopleValue,
  type PeopleEntry,
  type PeopleSource,
  type PeopleType,
} from './people';
import { SearchField, type SearchFieldProps } from '../text/SearchField';
import { ToggleGroup, ToggleItem } from '../choice/ToggleGroup';
import { useComponent } from '../../config/components';
import type { PartLayer } from '../../config/styles';

/** PeoplePickerPanel 的选项：可以在 createUi / Provider 的 components.PeoplePickerPanel.defaults 里统一设置 */
export interface PeoplePickerPanelOptions {
  /**
   * 两边列表的高度（CSS 长度）
   * @default '20rem'
   */
  listHeight?: string;
  /**
   * “最近”最多记几个
   * @default 20
   */
  recentLimit?: number;
}

/** 未声明的属性落到外层 div 上 */
export interface PeoplePickerPanelProps extends PartProps<'div'>, PeoplePickerPanelOptions {
  /** 每一项起始边（勾选框与头像）的部件属性 */
  propsStart?: PartProps<'span'>;
  /** 加载中的状态区的部件属性 */
  propsStatus?: PartProps<'div'>;
  /** 已选那一栏顶上（个数、清空）的部件属性 */
  propsHeader?: PartProps<'div'>;
  /** 左边浏览、右边已选的两栏栅格的部件属性 */
  propsGrid?: PartProps<'div'>;
  /** 数据来源 */
  source: PeopleSource;
  /** 选中的：父级写 _value={list} 双向绑定 */
  _value?: readonly PeopleEntry[];
  /** 能选哪几种，默认只有人员 */
  types?: readonly PeopleType[];
  /** 最多选几个；1 时勾一个就换掉原来的 */
  max?: number;
  /** 记“最近选过的”用的键（存在浏览器里）；不写时没有“最近”页 */
  recentKey?: string;
  /** 左边的部件属性 */
  propsBrowse?: PartProps<'div'>;
  /** 右边的部件属性 */
  propsSelected?: PartProps<'div'>;
  /** 搜索框的部件属性 */
  propsSearch?: Partial<SearchFieldProps>;
  /** 行首的头像（人员是头像，部门、角色是图标）的部件属性 */
  propsAvatar?: Partial<AvatarProps>;
  /** 每一行的勾选框的部件属性 */
  propsCheckbox?: Omit<Partial<CheckboxProps>, 'disabled'>;
  /** “全选”勾选框的部件属性 */
  propsSelectAll?: Omit<Partial<CheckboxProps>, 'indeterminate'>;
  /** 部门行“下级”按钮的部件属性 */
  propsDrill?: Partial<ButtonProps>;
  /** 已选一侧“清空”按钮的部件属性 */
  propsClear?: Partial<ButtonProps>;
  /** 已选的每一项“移除”按钮的部件属性 */
  propsRemove?: Partial<IconButtonProps>;
}

type Page = 'org' | 'roles' | 'recent';

/**
 * 人员与组织选择面板的配方：部件 root、grid（左右两栏）、browse（左边浏览）、selected（右边已选）、header（已选那栏顶上）、
 * selectAll（全选）、list（两边的滚动列表）、start（每一行的勾选框与头像）、status（加载中、空的提示）。
 * 搜索框、分页、面包屑、列表项、按钮跟着各自的 components.X
 */
export const peoplePickerPanelRecipe = css.recipe({
  name: 'PeoplePickerPanel',
  parts: [
    'root',
    'grid',
    'browse',
    'selected',
    'header',
    'selectAll',
    'list',
    'start',
    'drill',
    'clear',
    'remove',
    'status',
  ],
  base: {
    // 按自己的宽度决定左右排还是上下排
    root: { containerType: 'inline-size', minWidth: 0 },
    grid: {
      display: 'grid',
      gap: '_md',
      gridTemplateColumns: {
        default: 'minmax(0, 1fr)',
        '@container (min-width: 36rem)': 'minmax(0, 3fr) minmax(0, 2fr)',
      },
    },
    browse: { display: 'flex', flexDirection: 'column', gap: '_sm', minWidth: 0 },
    selected: [
      surfaceStyles.muted,
      {
        display: 'flex',
        flexDirection: 'column',
        gap: '_sm',
        minWidth: 0,
        // 左右不留：列表自己留（滚动条贴着边，行尾按钮的焦点环不被滚动区域裁掉），表头跟它对齐
        paddingBlock: '_sm',
      },
    ],
    header: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '_sm',
      minHeight: '2em',
      paddingInline: '_sm',
    },
    // 与列表里条目的勾选框对齐（可悬停的条目两侧留 sm）
    selectAll: { paddingInline: '_sm' },
    list: { minWidth: 0 },
    start: { display: 'flex', alignItems: 'center', gap: '_sm' },
    status: { display: 'flex', justifyContent: 'center', paddingBlock: '_lg', color: '_textMuted' },
  },
});

/** 人员与组织选择面板的部件（createUi / Provider 的 components.PeoplePickerPanel.styles 按它定制） */
export type PeoplePickerPanelPart = (typeof peoplePickerPanelRecipe.parts)[number];

/** 列表的视口：焦点只是用来滚动定位，不画焦点环 */
const peoplePickerPanelStyles = css.create({
  listViewport: { outlineStyle: 'none' },
});

/** 随属性变的样式：列表的高度 */
const peoplePickerPanelDynamicStyles = css.create({
  height: (height: string) => ({ height }),
});

/** 人员与组织选择面板 */
export const PeoplePickerPanel = _component(
  ({
    source,
    _value: value = _bindable<readonly PeopleEntry[]>([]),
    types = ['user'],
    max,
    recentKey,
    listHeight,
    recentLimit,
    propsBrowse,
    propsSelected,
    propsSearch,
    propsAvatar,
    propsCheckbox,
    propsSelectAll,
    propsDrill,
    propsClear,
    propsRemove,
    propsStart,
    propsStatus,
    propsHeader,
    propsGrid,
    ...rest
  }: PeoplePickerPanelProps) => {
    const lang = useLang();
    const ui = useComponent(peoplePickerPanelRecipe, () => ({ listHeight, recentLimit }), {
      listHeight: '20rem',
      recentLimit: 20,
    });
    /** 这次渲染的部件层与列表高度：渲染时算一次，各栏共用 */
    let s = {} as Readonly<Record<PeoplePickerPanelPart, PartLayer>>;
    let height = peoplePickerPanelDynamicStyles.height('20rem');
    // 存的键只在创建时取：换键要换一个面板
    const key = _untrack(recentKey);
    let recent = _fromRef(
      key
        ? usePersistentState<PeopleEntry[]>(`vtp.people.recent.${key}`, [])
        : (ref<PeopleEntry[]>([]) as Ref<PeopleEntry[]>),
    );
    let page = _state<Page>('org');
    let query = _state('');
    let path = _state<PeopleEntry[]>([]);
    let list = _state.raw<HTMLElement | null>(null);

    const searching = () => !!source.search && query.trim() !== '';
    const level = useRequest(
      (parent: PeopleEntry | null, signal) => source.children(parent, signal),
      { params: () => path.at(-1) ?? null, keepPrevious: false },
    );
    const found = useRequest((text: string, signal) => source.search!(text, signal), {
      params: () => query.trim(),
      debounce: 300,
      immediate: false,
      keepPrevious: false,
      enabled: searching,
    });
    const roles = useRequest((_: undefined, signal) => source.roles!(signal), {
      immediate: false,
    });
    watch(
      () => page,
      (next) => {
        if (next === 'roles' && roles.data == null && !roles.loading) {
          void roles.refresh();
        }
      },
    );

    const pages = (): Page[] => [
      'org',
      ...(source.roles ? (['roles'] as const) : []),
      ...(key ? (['recent'] as const) : []),
    ];
    const pageLabel: Record<Page, () => string> = {
      org: () => lang.peopleOrg,
      roles: () => lang.peopleRoles,
      recent: () => lang.peopleRecent,
    };

    /** 现在列出的：搜索结果，或当前页 */
    const shown = (): { items: readonly PeopleEntry[]; loading: boolean } => {
      // 防抖等待时请求还没发出：没有结果也没出错就算加载中，不先显示"没有找到"
      if (searching()) {
        return {
          items: found.data ?? [],
          loading: found.loading || (found.data === undefined && !found.error),
        };
      }
      if (page === 'roles') return { items: roles.data ?? [], loading: roles.loading };
      if (page === 'recent') return { items: recent, loading: false };
      return { items: level.data ?? [], loading: level.loading };
    };

    const selectedKeys = _derived(new Set(value.map(peopleKey)));
    const pickable = (entry: PeopleEntry) => types.includes(entry.type);
    const drillable = (entry: PeopleEntry) =>
      entry.type === 'department' && entry.hasChildren !== false;
    const full = () => max != null && max > 1 && value.length >= max;

    function remember(entry: PeopleEntry) {
      if (!key) return;
      recent = [
        toPeopleValue(entry),
        ...recent.filter((item) => peopleKey(item) !== peopleKey(entry)),
      ].slice(0, ui().options.recentLimit);
    }

    function toggle(entry: PeopleEntry) {
      const id = peopleKey(entry);
      if (selectedKeys.has(id)) {
        value = value.filter((item) => peopleKey(item) !== id);
        return;
      }
      if (max === 1) value = [toPeopleValue(entry)];
      else if (full()) return;
      else value = [...value, toPeopleValue(entry)];
      remember(entry);
    }

    /** 全选这一页能勾的；都勾上了时全部取消。有上限时加到满为止 */
    function toggleAll(items: readonly PeopleEntry[]) {
      const candidates = items.filter(pickable);
      if (candidates.every((entry) => selectedKeys.has(peopleKey(entry)))) {
        const drop = new Set(candidates.map(peopleKey));
        value = value.filter((item) => !drop.has(peopleKey(item)));
        return;
      }
      const adding = candidates.filter((entry) => !selectedKeys.has(peopleKey(entry)));
      const room = max != null ? Math.max(0, max - value.length) : adding.length;
      value = [...value, ...adding.slice(0, room).map(toPeopleValue)];
    }

    /** 进到一个部门：从搜索结果进去时面包屑只有它（不知道它的上级） */
    function open(department: PeopleEntry) {
      path = searching() ? [department] : [...path, department];
      query = '';
      page = 'org';
      void nextTick(() => list?.focus());
    }

    function onRowClick(entry: PeopleEntry, event: MouseEvent) {
      // 勾选框、按钮自己处理
      if ((event.target as Element).closest('button,input,label,a')) return;
      if (pickable(entry)) toggle(entry);
      else if (drillable(entry)) open(entry);
    }

    /** 行首的圆形标记：人员是头像，部门、角色是图标 */
    const badge = (entry: PeopleEntry): VNodeChild =>
      entry.type === 'user' ? (
        <Avatar
          {...mergePartProps<AvatarProps>(
            { name: entry.name, src: entry.avatar, size: 'sm' },
            propsAvatar,
          )}
        />
      ) : (
        <Avatar
          {...mergePartProps<AvatarProps>(
            {
              size: 'sm',
              fallback: <Icon icon={entry.type === 'department' ? Building : BriefcaseBusiness} />,
            },
            propsAvatar,
          )}
        />
      );

    function renderRow(entry: PeopleEntry): VNodeChild {
      const id = peopleKey(entry);
      const checked = selectedKeys.has(id);
      return (
        <ItemListItem
          key={id}
          start={
            <span {...mergeAttrs<'span'>(s.start, propsStart)}>
              {pickable(entry) && (
                <Checkbox
                  {...mergePartProps<CheckboxProps>({ 'aria-label': entry.name }, propsCheckbox, {
                    disabled: !checked && full(),
                  })}
                  _checked={checked}
                  onUpdate:_checked={() => toggle(entry)}
                />
              )}
              {badge(entry)}
            </span>
          }
          title={entry.name}
          description={entry.description}
          end={
            drillable(entry) && (
              <Button
                {...mergePartProps<ButtonProps>(
                  {
                    ...s.drill,
                    variant: 'ghost',
                    size: 'sm',
                    iconEnd: ChevronRight,
                    'aria-label': lang.peopleOpen(entry.name),
                  },
                  propsDrill,
                  { onClick: () => open(entry) },
                )}
              >
                {lang.peopleChildren}
              </Button>
            )
          }
          onClick={(event: MouseEvent) => onRowClick(entry, event)}
        />
      );
    }

    function renderBrowse(): VNodeChild {
      const { items, loading } = shown();
      const candidates = items.filter(pickable);
      const checkedCount = candidates.filter((entry) => selectedKeys.has(peopleKey(entry))).length;
      return (
        <div {...mergeAttrs<'div'>(s.browse, propsBrowse)}>
          {source.search && (
            <SearchField
              {...mergePartProps<SearchFieldProps>(
                { placeholder: lang.peopleSearch, 'aria-label': lang.peopleSearch },
                propsSearch,
              )}
              _value={query}
            />
          )}
          {!searching() && pages().length > 1 && (
            <ToggleGroup
              _value={page}
              onUpdate:_value={(next) => next && (page = next as Page)}
              required
              size="sm"
              aria-label={lang.peoplePages}
            >
              {pages().map((item) => (
                <ToggleItem key={item} value={item}>
                  {pageLabel[item]()}
                </ToggleItem>
              ))}
            </ToggleGroup>
          )}
          {!searching() && page === 'org' && (
            <Breadcrumbs
              items={[
                { key: '', label: lang.peopleRoot },
                ...path.map((department) => ({
                  key: peopleKey(department),
                  label: department.name,
                })),
              ]}
              onNavigate={(_, index) => (path = path.slice(0, index))}
            />
          )}
          {max !== 1 && candidates.length > 1 && (
            <Checkbox
              {...mergePartProps<CheckboxProps>({ ...s.selectAll, size: 'sm' }, propsSelectAll, {
                indeterminate: checkedCount > 0 && checkedCount < candidates.length,
              })}
              _checked={checkedCount === candidates.length}
              onUpdate:_checked={() => toggleAll(items)}
            >
              {lang.peopleSelectAll}
            </Checkbox>
          )}
          <ScrollArea
            focusable={false}
            {...s.list}
            sx={[s.list.sx, height]}
            propsViewport={{
              sx: peoplePickerPanelStyles.listViewport,
              ref: (element: unknown) => (list = element as HTMLElement | null),
              tabindex: -1,
            }}
          >
            {loading ? (
              <div {...mergeAttrs<'div'>(s.status, propsStatus)}>
                <Spinner label={lang.loading} />
              </div>
            ) : items.length === 0 ? (
              <Small {...s.status}>{searching() ? lang.peopleNoResult : lang.peopleEmpty}</Small>
            ) : (
              <ItemList
                hoverable
                density="compact"
                aria-label={pageLabel[searching() ? 'org' : page]()}
              >
                {items.map(renderRow)}
              </ItemList>
            )}
          </ScrollArea>
        </div>
      );
    }

    function renderSelected(): VNodeChild {
      return (
        <div {...mergeAttrs<'div'>(s.selected, propsSelected)}>
          <div {...mergeAttrs<'div'>(s.header, propsHeader)}>
            <Strong size="sm">{lang.peopleCount(value.length, max)}</Strong>
            {value.length > 0 && (
              <Button
                {...mergePartProps<ButtonProps>(
                  { ...s.clear, variant: 'link', size: 'sm' },
                  propsClear,
                  { onClick: () => (value = []) },
                )}
              >
                {lang.clear}
              </Button>
            )}
          </div>
          <ScrollArea {...s.list} sx={[s.list.sx, height]}>
            {value.length === 0 ? (
              <Small {...s.status}>{lang.peopleNothingSelected}</Small>
            ) : (
              <ItemList density="compact" inset="sm" aria-label={lang.peopleSelected}>
                {value.map((entry) => (
                  <ItemListItem
                    key={peopleKey(entry)}
                    start={badge(entry)}
                    title={entry.name}
                    description={entry.description ?? lang.peopleTypes[entry.type]}
                    end={
                      <IconButton
                        {...mergePartProps<IconButtonProps>(
                          {
                            ...s.remove,
                            icon: X,
                            variant: 'ghost',
                            size: 'sm',
                            'aria-label': lang.peopleRemove(entry.name),
                          },
                          propsRemove,
                          { onClick: () => toggle(entry) },
                        )}
                      />
                    }
                  />
                ))}
              </ItemList>
            )}
          </ScrollArea>
        </div>
      );
    }

    return () => {
      const current = ui();
      s = current.parts;
      height = peoplePickerPanelDynamicStyles.height(current.options.listHeight);
      return (
        <div {...mergeAttrs<'div'>(s.root, rest)}>
          <div {...mergeAttrs<'div'>(s.grid, propsGrid)}>
            {renderBrowse()}
            {renderSelected()}
          </div>
        </div>
      );
    };
  },
);
