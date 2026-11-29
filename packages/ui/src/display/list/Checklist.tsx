/**
 * 完成清单：一组要做完的事，每项的状态（完成、待办、超时、不适用、受阻）与它的上下文——怎么做、谁负责、哪天、证据、去处理。
 * 里程碑与交付证据、结项材料、上线检查、新用户的引导任务。参考 Shopify Polaris 的 Setup guide、GitHub 的任务列表。
 *
 *   <Checklist
 *     title="结项材料"
 *     summary
 *     items={[
 *       { label: '验收报告', status: 'done', date: '10-12', evidence: <Link href={url}>验证报告.pdf</Link> },
 *       { label: '财务复核意见', status: 'overdue', owner: '财务部', date: '计划 10-20', action: <Button>催办</Button> },
 *       { label: '合同签订记录', description: '谈定价格与生效日期，采购经理签字', owner: '采购部' },
 *     ]}
 *   />
 *   <Checklist layout="inline" items={…} />                    一行排开、放不下换行（详情行、卡片的一角）
 *   <Checklist layout="icons" aria-label="里程碑" items={…} />  只有一排状态图标（表格的格子里），读屏念每一项
 *   <Checklist items={tasks} onCheckedChange={(item, done) => save(item.key, done)} />   可以勾选（上线检查、引导任务）
 *
 * summary 在上面显示“已完成 2 / 3”与进度条（不适用的不算）。没完成的名称是次要色，不适用的划掉；
 * 超时的日期用危险色。每项的状态写在给读屏的文字里。
 *
 * 部件见 checklistRecipe（createUi / Provider 的 components.Checklist 按它定制）；各项的状态是 status 档位，
 * Item、Label、Date 上也写着 data-status。
 */
import { Ban, CircleAlert, CircleCheck, CircleDashed, CircleMinus } from '@lucide/icons';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { LinkUnderlineContext } from '../../base/Link';
import { useId, type VNodeChild } from 'vue';
import { Icon, type IconData } from '../../base/Icon';
import { VisuallyHidden } from '../../base/VisuallyHidden';
import { useLang } from '../../config/context';
import { useComponent } from '../../config/components';
import { Progress, type ProgressProps } from '../../feedback/Progress';
import { buttonBaseStyles } from '../../base/button-core';
import {
  dataAttrs,
  hasContent,
  mergeAttrs,
  mergePartProps,
  type PartProps,
} from '../../utils/props';
import { focusRingStyles, variantOf } from '../../utils/style/styles';
import { fontSizeStyles, relativeFontSizes, type TextSize } from '../../utils/style/typography';

/** 一项的状态 */
export interface ChecklistStatuses {
  /** 完成 */
  done: unknown;
  /** 待办（默认） */
  todo: unknown;
  /** 超时：过了计划日期还没完成 */
  overdue: unknown;
  /** 受阻：等别人、缺前提 */
  blocked: unknown;
  /** 不适用：这一次不用做，不算进进度 */
  skipped: unknown;
}

/** 清单的一项 */
export interface ChecklistItem {
  /** 唯一的 key；不写时用 label（label 是文字时）或位置 */
  key?: string;
  /** 名称 */
  label: VNodeChild;
  /** 状态，默认 todo */
  status?: keyof ChecklistStatuses;
  /** 说明：怎么做、要什么材料、缺的由谁出具 */
  description?: VNodeChild;
  /** 负责人（谁处理、谁出具） */
  owner?: VNodeChild;
  /** 日期：完成的日期，或计划日期（超时时用危险色） */
  date?: VNodeChild;
  /** 证据：附件、报告的链接 */
  evidence?: VNodeChild;
  /** 操作：上传证据、去处理、催办（结束边） */
  action?: VNodeChild;
}

/** 清单的排法 */
export interface ChecklistLayouts {
  /** 一项一行（默认）：状态、名称与说明、负责人 · 日期 · 证据，操作在结束边 */
  list: unknown;
  /** 一行排开、放不下换行：状态、名称、日期、证据 */
  inline: unknown;
  /** 只有一排状态图标：表格的格子里；悬停与读屏有每一项的说明 */
  icons: unknown;
}

/** Checklist 的选项：可以在 createUi / Provider 的 components.Checklist.defaults 里统一设置 */
export interface ChecklistOptions {
  /**
   * 排法
   * @default 'list'
   */
  layout?: keyof ChecklistLayouts;
  /**
   * 上面显示“已完成 2 / 3”与进度条（list 排法）
   * @default false
   */
  summary?: boolean;
  /** 字号档位；不写时继承 */
  size?: TextSize;
}

/** 未声明的属性落到外层元素上（list 是 div，inline 是 ul，icons 是 span） */
export interface ChecklistProps extends PartProps<'div'>, ChecklistOptions {
  /** 各项 */
  items: readonly ChecklistItem[];
  /** 可以勾选：状态图标变成复选按钮，点了报告新的完成状态（不适用、受阻的不能勾） */
  onCheckedChange?: (item: ChecklistItem, done: boolean) => void;
  /** 每一项（li）的部件属性，可以按项计算 */
  propsItem?: PartProps<'li'> | ((item: ChecklistItem) => PartProps<'li'>);
  /** 汇总行（“已完成 2 / 3”与进度条）的部件属性 */
  propsSummary?: PartProps<'div'>;
  /** 汇总行里进度条的部件属性 */
  propsProgress?: Partial<ProgressProps>;
  /** 列表（ul）的部件属性 */
  propsList?: PartProps<'ul'>;
  /** 状态（图标，可勾选时包着按钮）的部件属性 */
  propsStatus?: PartProps<'span'>;
  /** 可以勾选时状态里的复选按钮的部件属性（状态、名称由组件管理） */
  propsToggle?: PartProps<'button', ChecklistToggleManaged>;
  /** 名称与说明那一列的部件属性 */
  propsBody?: PartProps<'div'>;
  /** 名称的部件属性 */
  propsLabel?: PartProps<'span'>;
  /** 说明的部件属性 */
  propsDescription?: PartProps<'span'>;
  /** 负责人、日期、证据那一行的部件属性 */
  propsMeta?: PartProps<'span'>;
  /** 负责人的部件属性 */
  propsOwner?: PartProps<'span'>;
  /** 日期的部件属性（超时的用危险色） */
  propsDate?: PartProps<'span'>;
  /** 结束边的操作的部件属性 */
  propsAction?: PartProps<'div'>;
}

/** 复选按钮上由组件管理的属性 */
export type ChecklistToggleManaged =
  'type' | 'role' | 'aria-checked' | 'aria-labelledby' | 'disabled';

/**
 * 完成清单的配方：部件 root（list 是 div，inline 是 ul，icons 是 span）、summary（汇总行）、progress、list（ul）、
 * item（li）、status（状态）、icon（状态图标）、toggle（可勾选时的复选按钮）、body（名称与说明那一列）、label、
 * description、meta（负责人、日期、证据）、owner、date、action。
 * 档位：排法、字号；每项的 status（图标颜色；没完成的名称是次要色、不适用的划掉、超时的日期用危险色）
 */
export const checklistRecipe = css.recipe({
  name: 'Checklist',
  parts: [
    'root',
    'summary',
    'progress',
    'list',
    'item',
    'status',
    'icon',
    'toggle',
    'body',
    'label',
    'description',
    'meta',
    'owner',
    'date',
    'action',
  ],
  base: {
  root: {},
  summary: {
    display: 'grid',
    gridTemplateColumns: 'auto 1fr',
    alignItems: 'center',
    gap: '_md',
    fontSize: '_sm',
    color: '_textMuted',
  },
  progress: {},
  list: { display: 'grid', margin: 0, padding: 0, listStyle: 'none' },
  item: {},
  status: {},
  icon: {},
  // 可以勾选时的按钮：只有图标（去掉按钮外观的部分在 buttonBaseStyles，排在前面）
  toggle: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    // 图标只有 1em：可点的区域不小于 24px（WCAG 2.5.8）
    minWidth: '_sizes.minTarget',
    minHeight: '_sizes.minTarget',
    // 悬停同幽灵按钮：圆圈后面铺一层底色
    backgroundColor: { default: 'transparent', _hover: '_fillHover' },
    borderRadius: '_full',
    // 不适用、受阻的不能勾：只是不能点，不是"不允许"
    cursor: { default: 'pointer', _disabled: 'default' },
  },
  body: { display: 'grid', gap: '_xxs', minWidth: 0 },
  // 没完成的是次要色（完成、不适用的见 status 档位）
  label: { color: '_textMuted', overflowWrap: 'anywhere' },
  description: { fontSize: '_sm', color: '_textMuted' },
  meta: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: '_sm',
    rowGap: '_xxs',
    fontSize: '_sm',
    color: '_textMuted',
  },
  date: {},
  action: { display: 'flex', alignItems: 'center', gap: '_xs' },
  owner: { overflowWrap: 'anywhere' },
  },
  variants: {
    layout: {
      list: {
        root: { display: 'grid', gap: '_sm' },
        // 状态一列、内容一列、操作一列；状态贴着名称那一行
        item: {
          display: 'grid',
          gridTemplateColumns: 'auto minmax(0, 1fr) auto',
          columnGap: '_sm',
          alignItems: 'start',
          paddingBlock: '_xs',
        },
        status: {
          display: 'flex',
          alignItems: 'center',
          minHeight: '1lh',
          fontSize: relativeFontSizes.lg,
        },
      },
      inline: {
        root: {
          display: 'flex',
          flexWrap: 'wrap',
          columnGap: '_lg',
          rowGap: '_xs',
          margin: 0,
          padding: 0,
          listStyle: 'none',
        },
        item: { display: 'inline-flex', alignItems: 'center', gap: '_xs', whiteSpace: 'nowrap' },
        status: { display: 'flex', alignItems: 'center', fontSize: relativeFontSizes.lg },
      },
      icons: {
        root: { display: 'inline-flex', alignItems: 'center', gap: '_xxs' },
        status: { display: 'inline-flex' },
      },
    },
    size: variantOf(fontSizeStyles, 'root'),
    status: {
      done: { icon: { color: '_successText' }, label: { color: '_text' } },
      todo: { icon: { color: '_textMuted' } },
      overdue: { icon: { color: '_dangerText' }, date: { color: '_dangerText' } },
      blocked: { icon: { color: '_warningText' } },
      skipped: { icon: { color: '_textMuted' }, label: { textDecorationLine: 'line-through' } },
    },
  },
});

/** 完成清单的部件（createUi / Provider 的 components.Checklist.styles 按它定制） */
export type ChecklistPart = (typeof checklistRecipe.parts)[number];

const statusIcons: Record<keyof ChecklistStatuses, IconData> = {
  done: CircleCheck,
  todo: CircleDashed,
  overdue: CircleAlert,
  blocked: Ban,
  skipped: CircleMinus,
};

const keyOf = (item: ChecklistItem, index: number) =>
  item.key ?? (typeof item.label === 'string' ? item.label : String(index));

const statusOf = (item: ChecklistItem): keyof ChecklistStatuses => item.status ?? 'todo';

/** 完成清单 */
export const Checklist = _component(
  ({
    items,
    layout,
    summary,
    size,
    onCheckedChange,
    propsItem,
    propsSummary,
    propsProgress,
    propsList,
    propsStatus,
    propsToggle,
    propsBody,
    propsLabel,
    propsDescription,
    propsMeta,
    propsOwner,
    propsDate,
    propsAction,
    ...rest
  }: ChecklistProps) => {
    // 界面里的链接（指标的操作、附件、值）悬停才有下划线
    LinkUnderlineContext.provide(() => 'hover');
    const lang = useLang();
    const id = useId();
    const ui = useComponent(checklistRecipe, () => ({ layout, summary, size }), {
      layout: 'list',
      summary: false,
    });
    /** 一项的部件：按排法与它的状态 */
    const partsOf = (item: ChecklistItem) => ui({ status: statusOf(item) }).parts;

    const statusIcon = (item: ChecklistItem) => {
      const s = partsOf(item);
      return <Icon {...s.icon} icon={statusIcons[statusOf(item)]} />;
    };

    /** 状态：可以勾选时是复选按钮（名称是这一项的名称），否则是图标加给读屏的状态文字 */
    const status = (item: ChecklistItem, labelId: string) => {
      const state = statusOf(item);
      const s = partsOf(item);
      const attrs = mergeAttrs<'span'>(s.status, propsStatus);
      if (!onCheckedChange)
        return (
          <span {...attrs}>
            {statusIcon(item)}
            <VisuallyHidden>{lang.checklistStatus[state]}</VisuallyHidden>
          </span>
        );
      const done = state === 'done';
      return (
        <span {...attrs}>
          <button
            {...mergeAttrs<'button'>(
              {
                ...s.toggle,
                sx: [buttonBaseStyles.root, s.toggle.sx, focusRingStyles.visible],
                'aria-describedby': `${labelId}-status`,
                onClick: () => onCheckedChange(item, !done),
              },
              propsToggle,
              {
                type: 'button',
                role: 'checkbox',
                'aria-checked': done,
                'aria-labelledby': labelId,
                disabled: state === 'skipped' || state === 'blocked',
              },
            )}
          >
            {statusIcon(item)}
          </button>
          <VisuallyHidden id={`${labelId}-status`}>{lang.checklistStatus[state]}</VisuallyHidden>
        </span>
      );
    };

    /** 名称：没完成的是次要色，不适用的划掉（样式按 data-status） */
    const label = (item: ChecklistItem, labelId: string) => {
      const state = statusOf(item);
      return (
        <span
          {...mergeAttrs<'span'>(
            partsOf(item).label,
            propsLabel,
            { id: labelId, ...dataAttrs({ 'data-status': state }) },
          )}
        >
          {item.label}
        </span>
      );
    };

    /** 日期：超时的用危险色（样式按 data-status） */
    const date = (item: ChecklistItem) =>
      hasContent(item.date) && (
        <span
          {...mergeAttrs<'span'>(
            partsOf(item).date,
            propsDate,
            dataAttrs({ 'data-status': statusOf(item) }),
          )}
        >
          {item.date}
        </span>
      );

    /** 负责人 */
    const owner = (item: ChecklistItem) =>
      hasContent(item.owner) && (
        <span {...mergeAttrs<'span'>(ui().parts.owner, propsOwner)}>
          {item.owner}
        </span>
      );

    /** 读屏念的整组：名称与状态（icons 排法） */
    const iconsLabel = () =>
      lang.checklistIconsLabel(
        items.map((item) =>
          lang.checklistItemState(
            typeof item.label === 'string' ? item.label : '',
            lang.checklistStatus[statusOf(item)],
          ),
        ),
      );

    const counted = () => items.filter((item) => statusOf(item) !== 'skipped');
    const doneCount = () => counted().filter((item) => statusOf(item) === 'done').length;

    return () => {
      const { options, parts: s } = ui();
      if (options.layout === 'icons') {
        const label = iconsLabel();
        return (
          <span
            {...mergeAttrs<'span'>(
              s.root,
              rest as PartProps<'span'>,
              { role: 'img', 'aria-label': label, title: label },
            )}
          >
            {items.map((item, index) => (
              <span
                key={keyOf(item, index)}
                {...mergeAttrs<'span'>(s.status, propsStatus)}
              >
                {statusIcon(item)}
              </span>
            ))}
          </span>
        );
      }

      if (options.layout === 'inline')
        return (
          <ul {...mergeAttrs<'ul'>(s.root, rest as PartProps<'ul'>)}>
            {items.map((item, index) => {
              const labelId = `${id}-${index}`;
              const own = typeof propsItem === 'function' ? propsItem(item) : propsItem;
              return (
                <li
                  key={keyOf(item, index)}
                  {...mergeAttrs<'li'>(s.item, own)}
                  data-status={statusOf(item)}
                >
                  {status(item, labelId)}
                  {label(item, labelId)}
                  {hasContent(item.date) && (
                    <span {...mergeAttrs<'span'>(s.meta, propsMeta)}>
                      {date(item)}
                    </span>
                  )}
                  {item.evidence}
                </li>
              );
            })}
          </ul>
        );

      const total = counted().length;
      return (
        <div {...mergeAttrs<'div'>(s.root, rest)}>
          {options.summary && total > 0 && (
            <div {...mergeAttrs<'div'>(s.summary, propsSummary)}>
              <span>{lang.checklistSummary(doneCount(), total)}</span>
              <Progress
                {...mergePartProps<ProgressProps>(
                  {
                    size: 'xs',
                    tone: doneCount() === total ? 'success' : 'accent',
                    ...s.progress,
                  },
                  propsProgress,
                  {
                    value: doneCount(),
                    max: total,
                    'aria-label': lang.checklistSummary(doneCount(), total),
                  },
                )}
              />
            </div>
          )}
          <ul
            {...mergeAttrs<'ul'>(s.list, propsList)}
          >
            {items.map((item, index) => {
              const own = typeof propsItem === 'function' ? propsItem(item) : propsItem;
              const labelId = `${id}-${index}`;
              const meta = [item.owner, item.date, item.evidence].some(hasContent);
              return (
                <li
                  key={keyOf(item, index)}
                  {...mergeAttrs<'li'>(s.item, own)}
                  data-status={statusOf(item)}
                >
                  {status(item, labelId)}
                  <div {...mergeAttrs<'div'>(s.body, propsBody)}>
                    {label(item, labelId)}
                    {hasContent(item.description) && (
                      <span {...mergeAttrs<'span'>(s.description, propsDescription)}>
                        {item.description}
                      </span>
                    )}
                    {meta && (
                      <span {...mergeAttrs<'span'>(s.meta, propsMeta)}>
                        {owner(item)}
                        {date(item)}
                        {item.evidence}
                      </span>
                    )}
                  </div>
                  {hasContent(item.action) ? (
                    <div {...mergeAttrs<'div'>(s.action, propsAction)}>
                      {item.action}
                    </div>
                  ) : (
                    <span />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      );
    };
  },
);
