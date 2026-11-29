/**
 * 条目列表：一行一条，起始边是图标、色点或头像，中间是标题与说明，结束边是标记、数字或操作。
 * 待办、通知、我负责的任务、清单这类“界面里的列表”（正文里的列表用 List）。参考 Ant Design 的 List.Item.Meta。
 *
 *   <ItemList divided>
 *     <ItemListItem start={<StatusDot />} title={<Link href="/inbox">资料审核</Link>}
 *       description="PO-2026-0187 · 官网改版" end={<DeadlineBadge due="2026-10-23" />} />
 *   </ItemList>
 *
 * divided 在条目之间画线；hoverable 悬停时着底色；inset 是条目两侧的内边距（放在弹出层、
 * 卡片正文里时与容器的内边距对齐；悬停着底色、整条可点的条目不写时留 sm，底色与焦点环不贴着内容）。标题与说明默认单行省略不了时换行；align="start" 让起始边、结束边贴着第一行。
 *
 * 整条可点：写 href（标题是链接，走路由适配）或 onSelect（标题是按钮），标题伸展盖住整条，点哪里都一样；
 * 结束边的操作叠在上面照常可点。selected 是正在看的一条（主从视图左边的列表、收件箱）：底色换成选中色，
 * 链接或按钮带 aria-current。焦点环画在整条上。
 *
 *   <ItemListItem title={mail.subject} description={mail.from} selected={mail.id === current}
 *     onSelect={() => (current = mail.id)} />
 *
 * 部件见 itemListRecipe（createUi / Provider 的 components.ItemList 按它定制，列表与条目共用）。
 */
import { createContext, _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { ButtonBase, type ButtonBaseProps } from '../../base/ButtonBase';
import { Link, LinkUnderlineContext, type LinkProps } from '../../base/Link';
import { t } from '../../config/theme/tokens';
import { hasContent, mergeAttrs, mergePartProps, type PartProps } from '../../utils/props';
import { paddingInlineStyles, type Space } from '../../utils/style/styles';
import { variantOf } from '../../utils/style/styles';
import { useComponent } from '../../config/components';

/** 条目的疏密 */
export interface ItemListDensities {
  /** 紧凑：卡片里的短列表 */
  compact: unknown;
  /** 标准（默认）：弹出层、页面里的列表 */
  standard: unknown;
}

/** ItemList 的选项：可以在 createUi / Provider 的 components.ItemList.defaults 里统一设置 */
export interface ItemListOptions {
  /**
   * 条目之间画线
   * @default false
   */
  divided?: boolean;
  /**
   * 悬停时着底色：整条可点时
   * @default false
   */
  hoverable?: boolean;
  /**
   * 疏密
   * @default 'standard'
   */
  density?: keyof ItemListDensities;
  /**
   * 条目两侧的内边距（与弹出层、卡片的内边距对齐）
   * @default hoverable 或整条可点时 'sm'，否则不留
   */
  inset?: Space;
}

/** ItemList 交给条目的外观 */
const ItemListContext = createContext<() => ItemListOptions>('ItemList');

/** 未声明的属性落到 ul 上 */
export interface ItemListProps extends PartProps<'ul'>, ItemListOptions {
  /** ItemListItem */
  children?: VNodeChild;
}

/** 未声明的属性落到 li 上；原生的 title 属性让给标题，onSelect 是点了这一条（不是原生的选中文字事件） */
export interface ItemListItemProps extends PartProps<'li', 'title' | 'onSelect'> {
  /** 中间那一栏（标题、说明）的部件属性 */
  propsBody?: PartProps<'span'>;
  /** 结束边（操作、数值、时间）的部件属性 */
  propsEnd?: PartProps<'span'>;
  /** 起始边：图标、色点、头像、状态 */
  start?: VNodeChild;
  /** 标题：一句话，常是链接 */
  title?: VNodeChild;
  /** 标题下的说明（次要文字） */
  description?: VNodeChild;
  /** 结束边：标记、数字、时间、操作 */
  end?: VNodeChild;
  /**
   * 起始边、结束边与内容的对齐：center 垂直居中，start 贴着第一行（多行内容、色点对齐标题）
   * @default 'center'
   */
  align?: 'center' | 'start';
  /** 整条是链接：标题渲染成 Link（走路由适配），盖住整条 */
  href?: string;
  /** 整条是按钮：点了这一条（主从视图里选中、打开详情）；标题渲染成按钮，盖住整条 */
  onSelect?: (event: MouseEvent) => void;
  /** 正在看的一条：选中色的底色，整条可点时链接或按钮带 aria-current */
  selected?: boolean;
  /** 整条可点时不可用：变淡、点不了 */
  disabled?: boolean;
  /** 整条是链接时，标题那个 Link 的部件属性 */
  propsLink?: Partial<LinkProps>;
  /** 整条是按钮时，标题那个 ButtonBase 的部件属性 */
  propsButton?: Partial<ButtonBaseProps>;
  /** 标题的部件属性 */
  propsTitle?: PartProps<'span'>;
  /** 说明的部件属性 */
  propsDescription?: PartProps<'span'>;
  /** 说明下面的更多内容 */
  children?: VNodeChild;
}

/**
 * 条目列表的配方（ItemList 与 ItemListItem 共用）：部件 root（ul）、item（li）、start（起始边）、body（标题与说明）、
 * title、description、end（结束边）、action（整条可点时标题的链接或按钮）。
 * 档位：疏密、分隔线、悬停底色、两侧内边距；每条的 align、hasStart、interactive
 */
export const itemListRecipe = css.recipe({
  name: 'ItemList',
  parts: ['root', 'item', 'start', 'body', 'title', 'description', 'end', 'action'],
  base: {
  root: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column' },
  item: {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr) auto',
    columnGap: '_sm',
    alignItems: 'center',
    // 已选（data-selected）、不可用（可点的才有 data-disabled）跟着属性走；已选 + 悬停深一档
    opacity: { default: null, _disabled: '_disabled' },
    cursor: { default: null, _disabled: 'not-allowed' },
  },
  start: {},
  body: { display: 'flex', flexDirection: 'column', gap: '_xxs', minWidth: 0 },
  title: { minWidth: 0, overflowWrap: 'anywhere' },
  description: { color: '_textMuted', fontSize: '_xs', minWidth: 0, overflowWrap: 'anywhere' },
  end: { display: 'flex', alignItems: 'center', gap: '_xs', justifySelf: 'end' },
  // 标题的链接或按钮：看起来就是标题；::after 伸展盖住整条，点哪里都等于点它
  action: {
    // ButtonBase 为波纹定了位：改回 static，::after 才以整条（li）为准
    position: 'static',
    display: 'block',
    width: '_full',
    padding: 0,
    color: 'inherit',
    textAlign: 'start',
    textDecorationLine: 'none',
    outlineStyle: { default: 'none', _focusVisible: 'none' },
    cursor: 'inherit',
    '::after': { content: '""', position: 'absolute', inset: 0 },
  },
  },
  variants: {
    density: { compact: { item: { paddingBlock: '_xs' } }, standard: { item: { paddingBlock: '_sm' } } },
    divided: {
      true: {
        item: {
          borderBlockEndWidth: { default: '_xs', ':last-child': 0 },
          borderBlockEndStyle: 'solid',
          borderBlockEndColor: '_borderMuted',
        },
      },
      false: {},
    },
    hoverable: {
      true: {
        item: { backgroundColor: { default: null, _hover: '_fillHover' }, borderRadius: '_sm' },
      },
      false: {},
    },
    inset: variantOf(paddingInlineStyles, 'item'),
    // 色点、小图标贴着第一行的中线
    align: {
      center: {},
      start: {
        item: { alignItems: 'start' },
        start: { display: 'flex', alignItems: 'center', minHeight: '1lh' },
      },
    },
    // 没有 start 时第一列宽度为 0、不留间距
    hasStart: { true: {}, false: { item: { gridTemplateColumns: 'minmax(0, 1fr) auto' } } },
    // 整条可点：悬停着底色；焦点在标题的链接或按钮上时整条画焦点环；结束边的操作叠在伸展的标题上面，照常可点
    interactive: {
      true: {
        item: {
          position: 'relative',
          backgroundColor: { default: null, _hover: '_fillHover' },
          outlineStyle: { default: 'none', ':has([data-item-action]:focus-visible)': 'solid' },
          outlineWidth: '_sm',
          outlineColor: '_focusRing',
          outlineOffset: `calc(-1 * ${t.borderWidths.sm})`,
          borderRadius: '_sm',
        },
        end: { position: 'relative', zIndex: 1 },
      },
      false: {},
    },
    // 已选排在悬停底色后面：已选 + 悬停深一档
    selected: {
      true: { item: { backgroundColor: { default: '_accentSoft', _hover: '_accentSoftHover' } } },
      false: {},
    },
  },
});

/** 条目列表的部件（createUi / Provider 的 components.ItemList.styles 按它定制） */
export type ItemListPart = (typeof itemListRecipe.parts)[number];

/** 条目列表（ul） */
export const ItemList = _component(
  ({
    divided,
    hoverable,
    density,
    inset,
    children,
    ...rest
  }: ItemListProps) => {
    const ui = useComponent(itemListRecipe, () => ({ divided, hoverable, density, inset }), {
      divided: false,
      hoverable: false,
      density: 'standard',
    });
    ItemListContext.provide(() => ui().options);
    // 条目里的链接（标题、附件）悬停才有下划线：一列下来都带下划线太重
    LinkUnderlineContext.provide(() => 'hover');
    return () => <ul {...mergeAttrs<'ul'>(ui().parts.root, rest)}>{children}</ul>;
  },
);

/** 条目列表的一条（li） */
export const ItemListItem = _component(
  ({
    start,
    title,
    description,
    end,
    align = 'center',
    href,
    onSelect,
    selected = false,
    disabled = false,
    propsLink,
    propsButton,
    propsTitle,
    propsDescription,
    children,
    propsBody,
    propsEnd,
    ...rest
  }: ItemListItemProps) => {
    /** 标题：整条可点时包成伸展的链接或按钮 */
    const ui = useComponent(itemListRecipe, () => ({}));
    const renderTitle = (s: ReturnType<typeof ui>['parts']) => {
      const action = {
        sx: s.action.sx,
        'data-item-action': '',
        'aria-current': selected ? ('true' as const) : undefined,
      };
      if (href != null && !disabled) {
        return (
          <Link {...mergePartProps<LinkProps>({ ...action, href, underline: 'none' }, propsLink)}>
            {title}
          </Link>
        );
      }
      if (onSelect) {
        return (
          <ButtonBase
            {...mergePartProps<ButtonBaseProps>(
              { ...action, ripple: false, disabled, onClick: onSelect },
              propsButton,
            )}
          >
            {title}
          </ButtonBase>
        );
      }
      return title;
    };
    const look = ItemListContext.inject((): ItemListOptions => ({}));
    return () => {
      const { divided = false, hoverable = false, density = 'standard', inset } = look();
      const interactive = href != null || onSelect != null;
      const s = ui({
        density,
        divided,
        hoverable,
        inset: inset ?? (hoverable || interactive ? 'sm' : undefined),
        align,
        hasStart: start != null,
        interactive,
        selected,
      }).parts;
      return (
        <li
          {...mergeAttrs<'li'>(s.item, rest)}
          data-selected={selected || undefined}
          data-disabled={(interactive && disabled) || undefined}
        >
          {hasContent(start) && (
            <span {...mergeAttrs<'span'>(s.start)}>{start}</span>
          )}
          <span {...mergeAttrs<'span'>(s.body, propsBody)}>
            {hasContent(title) && (
              <span {...mergeAttrs<'span'>(s.title, propsTitle)}>{renderTitle(s)}</span>
            )}
            {hasContent(description) && (
              <span {...mergeAttrs<'span'>(s.description, propsDescription)}>
                {description}
              </span>
            )}
            {children}
          </span>
          {end != null ? (
            <span {...mergeAttrs<'span'>(s.end, propsEnd)}>
              {end}
            </span>
          ) : (
            <span />
          )}
        </li>
      );
    };
  },
);
