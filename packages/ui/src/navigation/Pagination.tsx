/**
 * 分页（nav > ul）：上一页、页码、省略号、下一页，当前页带 aria-current="page"。
 * 页码序列用 utils/data/pagination.ts（项数固定，翻页时按钮不跳动）；按钮用 Button / IconButton，文案取语言包。
 *
 *   <Pagination _page={page} total={320} pageSize={20} />
 *   <Pagination page={page} pageCount={12} href={(n) => `/articles?page=${n}`} />   渲染为链接（可分享、可被收录）
 */
import { ChevronLeft, ChevronRight, Ellipsis } from '@lucide/icons';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { Button, type ButtonProps } from '../base/Button';
import { Icon } from '../base/Icon';
import { IconButton, type IconButtonProps } from '../base/IconButton';
import { IconLinkButton, type IconLinkButtonProps } from '../base/IconLinkButton';
import { LinkButton, type LinkButtonProps } from '../base/LinkButton';
import { useLang } from '../config/context';
import { paginationItems } from '../utils/data/pagination';
import { mergeAttrs, mergePartProps, mergeProps, type PartProps } from '../utils/props';
import type { TextSize } from '../utils/style/typography';
import { clamp } from '../utils/data/number';
import { FlexList, type FlexProps } from '../layout/Flex';
import { t } from '../config/theme/tokens';
import { useComponent } from '../config/components';

/** Pagination 的选项：可以在 createUi / Provider 的 components.Pagination.defaults 里统一设置 */
export interface PaginationOptions {
  /**
   * 每页条数
   * @default 10
   */
  pageSize?: number;
  /**
   * 当前页左右各显示几页
   * @default 1
   */
  siblings?: number;
  /**
   * 首尾各固定显示几页
   * @default 1
   */
  boundaries?: number;
  /**
   * 显示总条数（需要 total）
   * @default false
   */
  showTotal?: boolean;
  /**
   * 字号档位，按钮随之缩放
   * @default 'sm'
   */
  size?: TextSize;
}

/** 未声明的属性落到 nav 上；aria-label 默认取语言包（分页） */
export interface PaginationProps extends PartProps<'nav'>, PaginationOptions {
  /** 当前页，从 1 开始：父级写 _page={x} */
  _page?: number;
  /** 总页数；不写时按 total 与 pageSize 算 */
  pageCount?: number;
  /** 总条数：给了就能算页数，showTotal 时显示“共 n 条” */
  total?: number;
  /** 给了就渲染为链接：每页的地址 */
  href?: (page: number) => string;
  /** 不可用：页码、上一页、下一页都不能点 */
  disabled?: boolean;
  /** 列表（ul）的部件属性 */
  propsList?: Partial<FlexProps<'ul'>>;
  /** 每一项（li，包着按钮或省略号）的部件属性 */
  propsItem?: PartProps<'li'>;
  /** 页码按钮的部件属性（按钮或链接按钮），可以按页计算 */
  propsPage?:
    | Omit<Partial<ButtonProps & LinkButtonProps>, 'aria-current'>
    | ((page: number) => Omit<Partial<ButtonProps & LinkButtonProps>, 'aria-current'>);
  /** 上一页、下一页按钮的部件属性（有 href 时是图标链接按钮） */
  propsStep?: Omit<Partial<IconButtonProps & IconLinkButtonProps>, 'disabled' | 'rel'>;
  /** 省略号的部件属性 */
  propsEllipsis?: PartProps<'span', 'aria-hidden'>;
  /** 总条数文字的部件属性 */
  propsTotal?: PartProps<'span'>;
}

/** 页码、省略号等宽：翻页时位置不晃 */
const cellWidth = `max(${t.sizes.control}, ${t.sizes.minTarget})`;

/**
 * 分页的配方：部件 root（nav）、list（ul）、item（li）、page（页码按钮）、step（上一页、下一页）、ellipsis、total。
 * 页码与翻页是按钮，当前页的样子（soft / accent）跟着按钮的定制
 */
export const paginationRecipe = css.recipe({
  name: 'Pagination',
  parts: ['root', 'list', 'item', 'page', 'step', 'ellipsis', 'total'],
  base: {
    root: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '_md' },
    list: {},
    item: {},
    page: { minWidth: cellWidth, paddingInline: '_xs', fontVariantNumeric: 'tabular-nums' },
    step: {},
    ellipsis: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: cellWidth,
      color: '_textMuted',
    },
    total: { color: '_textMuted', fontVariantNumeric: 'tabular-nums' },
  },
});

/** 分页的部件（createUi / Provider 的 components.Pagination.styles 按它定制） */
export type PaginationPart = (typeof paginationRecipe.parts)[number];

/** 分页：上一页、页码、省略号、下一页 */
export const Pagination = _component(
  ({
    _page: page = _bindable(1),
    pageCount,
    total,
    pageSize,
    siblings,
    boundaries,
    showTotal,
    href,
    size,
    disabled = false,
    propsList,
    propsItem,
    propsPage,
    propsStep,
    propsEllipsis,
    propsTotal,
    ...rest
  }: PaginationProps) => {
    const lang = useLang();
    const ui = useComponent(
      paginationRecipe,
      () => ({ pageSize, siblings, boundaries, showTotal, size }),
      { pageSize: 10, siblings: 1, boundaries: 1, showTotal: false, size: 'sm' },
    );
    /** 这次渲染的选项与部件层：渲染时算一次，各个按钮共用 */
    let { options: o, parts: s } = ui();
    const count = _derived(
      Math.max(1, pageCount ?? Math.ceil((total ?? 0) / ui().options.pageSize)),
    );
    // 显示用的当前页：总数变少（筛选后）时父级的 page 可能超出范围，夹回去，不显示不存在的页
    const current = _derived(clamp(page, 1, count));

    function go(target: number) {
      page = clamp(target, 1, count);
    }

    /** 一个页码：当前页是实底，其余是 ghost；有 href 时是链接 */
    function pageButton(target: number) {
      const isCurrent = target === current;
      const own = typeof propsPage === 'function' ? propsPage(target) : propsPage;
      const shared = mergeProps<ButtonProps & LinkButtonProps>(
        {
          ...s.page,
          size: o.size,
          variant: isCurrent ? 'soft' : 'ghost',
          tone: isCurrent ? 'accent' : 'neutral',
          'aria-label': lang.pageLabel(target),
          disabled: disabled || undefined,
        },
        own,
        // 换页写在受管层：使用方 propsPage 里的 onClick 先执行，preventDefault 可以拦下
        { 'aria-current': isCurrent ? 'page' : undefined, onClick: () => go(target) },
      );
      return href ? (
        <LinkButton {...(shared as LinkButtonProps)} href={href(target)}>
          {target}
        </LinkButton>
      ) : (
        <Button {...(shared as ButtonProps)}>{target}</Button>
      );
    }

    /** 上一页、下一页：到头时不可用；有 href 时也是链接（rel="prev" / "next"），与页码一样可分享 */
    function stepButton(direction: -1 | 1) {
      const target = current + direction;
      const out = target < 1 || target > count;
      const blocked = disabled || out;
      const shared = {
        ...s.step,
        size: o.size,
        variant: 'ghost',
        tone: 'neutral',
        icon: direction < 0 ? ChevronLeft : ChevronRight,
        propsIcon: { flipInRtl: true },
        'aria-label': direction < 0 ? lang.previousPage : lang.nextPage,
      } as const;
      return href ? (
        <IconLinkButton
          {...mergePartProps<IconLinkButtonProps>(
            { ...shared, href: href(out ? current : target) },
            propsStep,
            {
              disabled: blocked,
              rel: direction < 0 ? 'prev' : 'next',
              onClick: () => go(target),
            },
          )}
        />
      ) : (
        <IconButton
          {...mergePartProps<IconButtonProps>(shared, propsStep, {
            disabled: blocked,
            onClick: () => go(target),
          })}
        />
      );
    }

    return () => {
      ({ options: o, parts: s } = ui());
      const { siblings, boundaries, showTotal } = o;
      return (
        <nav {...mergeAttrs<'nav'>({ ...s.root, 'aria-label': lang.pagination }, rest)}>
          <FlexList
            {...mergePartProps<FlexProps<'ul'>>(
              { ...s.list, align: 'center', gap: 'xs' },
              propsList,
            )}
          >
            <li {...mergeAttrs<'li'>(s.item, propsItem)}>{stepButton(-1)}</li>
            {paginationItems({ page: current, pageCount: count, siblings, boundaries }).map(
              (item) => (
                <li key={item} {...mergeAttrs<'li'>(s.item, propsItem)}>
                  {typeof item === 'number' ? (
                    pageButton(item)
                  ) : (
                    <span
                      {...mergeAttrs<'span'>(s.ellipsis, propsEllipsis, {
                        'aria-hidden': true,
                      })}
                    >
                      <Icon icon={Ellipsis} />
                    </span>
                  )}
                </li>
              ),
            )}
            <li {...mergeAttrs<'li'>(s.item, propsItem)}>{stepButton(1)}</li>
          </FlexList>
          {showTotal && total != null && (
            <span {...mergeAttrs<'span'>(s.total, propsTotal)}>{lang.paginationTotal(total)}</span>
          )}
        </nav>
      );
    };
  },
);
