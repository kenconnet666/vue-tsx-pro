/**
 * 分页栏：表格、列表下方的一整行，起始边是“第 1–20 条，共 320 条”，结束边是页码、每页条数、跳页。
 * 拼的是 Pagination、PageSizeSelect、PageJump，换每页条数时回到第 1 页。
 *
 *   <PaginationBar _page={page} _pageSize={size} total={320} />
 *   <PaginationBar _page={tasks.page} _pageSize={tasks.pageSize} total={tasks.total} />   接 useTableQuery
 *
 * 占满所在的行；窄于 36em 时不显示跳页，窄于 24em 时总数单独一行。只要其中几样时用 showTotal / showSizeSelect / showJump 关掉，
 * 或者直接并排三个组件。
 *
 * 部件：Root（div）、Total（span）、Controls（div）、Pagination、SizeSelect（PageSizeSelect）、Jump（PageJump）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useLang } from '../config/context';
import { clamp } from '../utils/data/number';
import { mergeAttrs, mergePartProps, type PartProps } from '../utils/props';
import { fontSizeStyles, type TextSize } from '../utils/style/typography';
import { PageJump, type PageJumpProps } from './PageJump';
import { PageSizeSelect, type PageSizeSelectProps } from './PageSizeSelect';
import { Pagination, type PaginationProps } from './Pagination';
import { useComponent } from '../config/components';
import { variantOf } from '../utils/style/styles';

/** 当前页显示的是哪几条 */
export interface PageRange {
  /** 第一条的序号，从 1 开始；没有数据时是 0 */
  from: number;
  /** 最后一条的序号 */
  to: number;
  /** 总条数 */
  total: number;
}

/** PaginationBar 的选项：可以在 createUi / Provider 的 components.PaginationBar.defaults 里统一设置 */
export interface PaginationBarOptions {
  /** 每页条数的选项，默认 [10, 20, 50, 100] */
  pageSizeOptions?: readonly number[];
  /**
   * 每页条数选择
   * @default true
   */
  showSizeSelect?: boolean;
  /**
   * 跳页（窄于 36em 时不显示）
   * @default true
   */
  showJump?: boolean;
  /**
   * 字号档位，各部分随之缩放
   * @default 'sm'
   */
  size?: TextSize;
}

/** 未声明的属性落到外层 div 上；分页导航的名称用 propsPagination 的 aria-label */
export interface PaginationBarProps extends PartProps<'div'>, PaginationBarOptions {
  /** 当前页，从 1 开始：父级写 _page={x} */
  _page?: number;
  /** 每页条数：父级写 _pageSize={x}，默认 10 */
  _pageSize?: number;
  /** 总条数 */
  total: number;
  /** 起始边的总数：默认 true（“第 1–20 条，共 320 条”），也可以给函数自己写 */
  showTotal?: boolean | ((range: PageRange) => VNodeChild);
  /** 不可用：页码、每页条数、跳页都不能操作 */
  disabled?: boolean;
  /** 总数文字的部件属性 */
  propsTotal?: PartProps<'span'>;
  /** 结束边那一组（页码、条数、跳页）的部件属性 */
  propsControls?: PartProps<'div'>;
  /** 页码（Pagination）的部件属性 */
  propsPagination?: Partial<PaginationProps>;
  /** 每页条数（PageSizeSelect）的部件属性 */
  propsSizeSelect?: Partial<PageSizeSelectProps>;
  /** 跳页（PageJump）的部件属性 */
  propsJump?: Partial<PageJumpProps>;
}

/**
 * 分页栏的配方：部件 root、total（总数文字）、controls（结束边的页码、条数、跳页）、jump（跳页的外层）；档位：字号。
 * 页码、每页条数、跳页跟着各自的定制
 */
export const paginationBarRecipe = css.recipe({
  name: 'PaginationBar',
  parts: ['root', 'total', 'controls', 'jump'],
  base: {
    // 按自己的宽度决定显示什么：放在侧栏、卡片里时也合适
    root: {
      containerType: 'inline-size',
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      rowGap: '_sm',
      columnGap: '_md',
    },
    total: {
      flexBasis: { default: 'auto', '@container (max-width: 24em)': '100%' },
      color: '_textMuted',
      fontVariantNumeric: 'tabular-nums',
    },
    controls: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      rowGap: '_sm',
      columnGap: '_md',
      marginInlineStart: 'auto',
    },
    jump: { display: { default: 'inline-flex', '@container (max-width: 36em)': 'none' } },
  },
  variants: {
    size: variantOf(fontSizeStyles, 'root'),
  },
});

/** 分页栏的部件（createUi / Provider 的 components.PaginationBar.styles 按它定制） */
export type PaginationBarPart = (typeof paginationBarRecipe.parts)[number];

/** 分页栏：总数、页码、每页条数、跳页 */
export const PaginationBar = _component(
  ({
    _page: page = _bindable(1),
    _pageSize: pageSize = _bindable(10),
    total,
    pageSizeOptions,
    showTotal = true,
    showSizeSelect,
    showJump,
    size,
    disabled = false,
    propsTotal,
    propsControls,
    propsPagination,
    propsSizeSelect,
    propsJump,
    ...rest
  }: PaginationBarProps) => {
    const lang = useLang();
    const ui = useComponent(
      paginationBarRecipe,
      () => ({ pageSizeOptions, showSizeSelect, showJump, size }),
      { showSizeSelect: true, showJump: true, size: 'sm' },
    );
    const pageCount = _derived(Math.max(1, Math.ceil(total / pageSize)));
    // 总数变少（筛选后）时父级的 page 可能超出范围：显示时夹回去，同 Pagination
    const range = _derived.by((): PageRange => {
      const current = clamp(page, 1, pageCount);
      return total === 0
        ? { from: 0, to: 0, total }
        : {
            from: (current - 1) * pageSize + 1,
            to: Math.min(current * pageSize, total),
            total,
          };
    });

    function renderTotal(s: ReturnType<typeof ui>['parts']) {
      if (!showTotal) return null;
      const content =
        typeof showTotal === 'function'
          ? showTotal(range)
          : range.total === 0
            ? lang.paginationTotal(0)
            : lang.paginationRange(range.from, range.to, range.total);
      return <span {...mergeAttrs<'span'>(s.total, propsTotal)}>{content}</span>;
    }

    return () => {
      const {
        options: { pageSizeOptions, showSizeSelect, showJump, size },
        parts: s,
      } = ui();
      return (
        <div {...mergeAttrs<'div'>(s.root, rest)}>
          {renderTotal(s)}
          <div {...mergeAttrs<'div'>(s.controls, propsControls)}>
            <Pagination
              {...mergePartProps<PaginationProps>({ size, disabled }, propsPagination)}
              _page={page}
              total={total}
              pageSize={pageSize}
            />
            {showSizeSelect && (
              <PageSizeSelect
                {...mergePartProps<PageSizeSelectProps>(
                  { options: pageSizeOptions, size, disabled },
                  propsSizeSelect,
                  { onSizeChange: () => (page = 1) },
                )}
                _value={pageSize}
              />
            )}
            {showJump && pageCount > 1 && (
              <PageJump
                {...mergePartProps<PageJumpProps>(
                  { ...s.jump, pageCount, size, propsInput: { disabled } },
                  propsJump,
                )}
                _page={page}
              />
            )}
          </div>
        </div>
      );
    };
  },
);
