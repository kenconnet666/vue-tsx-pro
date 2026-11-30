/**
 * 步骤条（ol）：多步流程里的位置（下单、注册、配置向导、任务的流转）。当前步骤带 aria-current="step"，
 * 已完成的步骤显示对勾（Lucide 的 Check），出错的步骤显示警示图标；已完成、未开始、出错另有读屏文字，不只靠颜色。
 *
 *   <Steps current={1} items={[{ title: '填写信息' }, { title: '确认订单' }, { title: '完成' }]} />
 *   <Steps _current={step} items={items} navigable />               已完成的步骤可以点回去
 *   <Steps current={2} items={[{ title: '概览', href: '/task/1' }, …]} />   已完成的步骤是链接
 *
 * 每一步的状态默认按 current 推出（之前已完成、当前、之后未开始），item 的 status 可以改：出错的一步、非线性的流程。
 * 部件与状态见 stepsRecipe（createUi / Provider 的 components.Steps 按它定制，状态的颜色用 variants.state 改）。
 */
import { Check } from '@lucide/icons';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { ButtonBase, type ButtonBaseProps } from '../base/ButtonBase';
import { Icon, type IconData } from '../base/Icon';
import { VisuallyHidden } from '../base/VisuallyHidden';
import { useLang } from '../config/context';
import { useRouterLink } from '../utils/dom/link';
import { mergeAttrs, mergePartProps, type PartProps } from '../utils/props';
import { focusRingStyles, variantOf } from '../utils/style/styles';
import { statusIcons } from '../utils/style/tone-styles';
import { fontSizeStyles, relativeFontSizes, type TextSize } from '../utils/style/typography';
import { FlexOrderedList, type FlexProps } from '../layout/Flex';
import { t } from '../config/theme/tokens';
import { useComponent } from '../config/components';

/** 步骤条方向 */
export interface StepsOrientations {
  /** 横排（默认） */
  horizontal: unknown;
  /** 竖排：步骤多、说明长时；步骤之间有竖的连接线 */
  vertical: unknown;
}

/** 步骤的状态 */
export interface StepStates {
  /** 已完成：对勾、品牌色 */
  complete: unknown;
  /** 当前：aria-current="step" */
  current: unknown;
  /** 未开始 */
  upcoming: unknown;
  /** 出错：警示图标、危险色 */
  error: unknown;
}

/** 步骤的状态：已完成、当前、未开始、出错 */
export type StepState = keyof StepStates;

/** 一个步骤 */
export interface StepItem {
  /** 唯一的 key；不写时用位置 */
  key?: string;
  /** 标题 */
  title: VNodeChild;
  /** 说明（标题下面的小字） */
  description?: VNodeChild;
  /** 代替序号的图标；已完成时仍显示对勾，出错时仍显示警示图标 */
  icon?: IconData;
  /** 状态；不写时按 current 推出 */
  status?: StepState;
  /** 地址：已完成的这一步渲染成链接（走路由适配），点了跳过去 */
  href?: string;
  /** 不可点回（即使已完成、有 href 或 navigable） */
  disabled?: boolean;
}

/** Steps 的选项：可以在 createUi / Provider 的 components.Steps.defaults 里统一设置 */
export interface StepsOptions {
  /**
   * 方向
   * @default 'horizontal'
   */
  orientation?: keyof StepsOrientations;
  /** 字号档位：圆圈、文字随之缩放；不写时继承上下文字号 */
  size?: TextSize;
}

/** 未声明的属性落到 ol 上；aria-label 是步骤条的名称 */
export interface StepsProps extends PartProps<'ol'>, StepsOptions {
  /** 步骤 */
  items: readonly StepItem[];
  /** 当前步骤的序号，从 0 开始：父级可以写 _current={x}，配合 navigable 点回已完成的步骤 */
  _current?: number;
  /** 已完成、出错的步骤可以点击回去：点了写回 current */
  navigable?: boolean;
  /** 每个步骤（li）的部件属性，可以按项计算 */
  propsItem?:
    | PartProps<'li', 'aria-current'>
    | ((item: StepItem, index: number) => PartProps<'li', 'aria-current'>);
  /** 序号圆圈的部件属性 */
  propsIndicator?: PartProps<'span', 'aria-hidden'>;
  /** 可点回的步骤外层（按钮，或有 href 时的链接）的部件属性 */
  propsTrigger?: Omit<Partial<ButtonBaseProps> & PartProps<'a'>, 'href'>;
  /** 文字区（标题与说明的容器）的部件属性 */
  propsText?: PartProps<'span'>;
  /** 标题的部件属性 */
  propsTitle?: PartProps<'span'>;
  /** 说明的部件属性 */
  propsDescription?: PartProps<'span'>;
  /** 步骤之间连接线的部件属性 */
  propsConnector?: PartProps<'span', 'aria-hidden'>;
}

/**
 * 步骤条的配方：部件 root（ol）、item（li）、trigger（可点回的步骤外层：按钮或链接）、indicator（序号圆圈）、
 * text、title、description、connector（步骤之间的连接线）。档位：方向、字号、这一步的状态（圆圈的颜色、已完成之后的连接线）
 */
export const stepsRecipe = css.recipe({
  name: 'Steps',
  parts: ['root', 'item', 'trigger', 'indicator', 'text', 'title', 'description', 'connector'],
  base: {
    root: {},
    item: {
      display: 'flex',
      flexGrow: 1,
      flexBasis: 0,
      alignItems: 'flex-start',
      gap: '_sm',
      minWidth: 0,
    },
    // 可点回的步骤：整块是按钮或链接
    // 去掉按钮默认外观、焦点环、波纹由 ButtonBase 给出
    trigger: {
      display: 'flex',
      alignItems: 'flex-start',
      gap: '_sm',
      borderRadius: '_sm',
      textAlign: 'start',
      // 悬停同幽灵按钮：可以点回去的步骤一眼看得出
      backgroundColor: { default: 'transparent', _hover: '_fillHover' },
    },
    indicator: {
      boxSizing: 'border-box',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      width: '2em',
      height: '2em',
      borderWidth: '_xs',
      borderStyle: 'solid',
      borderRadius: '_full',
      // 用 em 而不是 _sm（默认字号下 13 / 14 ≈ 0.93）：随 size 缩放
      fontSize: relativeFontSizes.sm,
      fontWeight: '_semibold',
      // 走到下一步时圆圈换色、连接线变色都过渡，不是一下跳过去
      transition: `background-color ${t.durations.md} ${t.easings.standard}, border-color ${t.durations.md} ${t.easings.standard}, color ${t.durations.md} ${t.easings.standard}`,
    },
    text: { display: 'grid', gap: '_xs', paddingBlockStart: '0.3em', minWidth: 0 },
    title: { fontWeight: '_medium' },
    description: { color: '_textMuted', fontSize: relativeFontSizes.sm },
    // 步骤之间的连接线：横排在标题右侧延伸，对齐圆圈的中线（圆圈高 2 × 0.93em）；带说明的步骤更高，按整项居中会偏下
    connector: {
      flexGrow: 1,
      alignSelf: 'flex-start',
      marginBlockStart: `calc(0.93em - ${t.borderWidths.xs} / 2)`,
      minWidth: '_space.lg',
      height: '_borderWidths.xs',
      backgroundColor: '_border',
      transition: `background-color ${t.durations.md} ${t.easings.standard}`,
    },
  },
  variants: {
    orientation: {
      horizontal: {},
      vertical: {
        // 竖排：高度随内容，连接线相对这一项定位
        item: { flexGrow: 0, flexBasis: 'auto', position: 'relative' },
        // 竖排：从圆圈下面一直连到下一步的圆圈（圆圈宽 2 × 0.93em，中线在 0.93em）
        connector: {
          position: 'absolute',
          insetInlineStart: '0.93em',
          insetBlockStart: `calc(1.86em + ${t.space.xs})`,
          insetBlockEnd: `calc(-1 * ${t.space.lg} + ${t.space.xs})`,
          width: '_borderWidths.xs',
          height: 'auto',
          minWidth: 0,
          // 两端都定了位置时按 align-self 对齐：横排的 flex-start 会让空的 span 缩成 0 高，这里要拉伸
          alignSelf: 'stretch',
          marginBlockStart: 0,
          marginInlineStart: `calc(${t.borderWidths.xs} / -2)`,
        },
      },
    },
    size: variantOf(fontSizeStyles, 'root'),
    // 圆圈按状态换色；已完成的一步后面的连接线用品牌色
    state: {
      complete: {
        indicator: { borderColor: '_accent', backgroundColor: '_accent', color: '_accentContrast' },
        connector: { backgroundColor: '_accent' },
      },
      current: { indicator: { borderColor: '_accent', color: '_accentText' } },
      upcoming: { indicator: { borderColor: '_border', color: '_textMuted' } },
      error: {
        indicator: { borderColor: '_danger', backgroundColor: '_dangerSoft', color: '_dangerText' },
      },
    },
  },
});

/** 步骤条的部件（createUi / Provider 的 components.Steps.styles 按它定制） */
export type StepsPart = (typeof stepsRecipe.parts)[number];

/** 可点回的步骤是链接时：去掉链接的颜色与下划线 */
const stepsStyles = css.create({
  link: { color: 'inherit', textDecorationLine: 'none' },
});

/** 步骤条：已完成、当前、未开始、出错；已完成的步骤可以点回去或是链接 */
export const Steps = _component(
  ({
    items,
    _current: current = _bindable(0),
    orientation,
    size,
    navigable = false,
    propsItem,
    propsIndicator,
    propsTrigger,
    propsText,
    propsTitle,
    propsDescription,
    propsConnector,
    ...rest
  }: StepsProps) => {
    const lang = useLang();
    const router = useRouterLink();
    const ui = useComponent(stepsRecipe, () => ({ orientation, size }), {
      orientation: 'horizontal',
    });
    return () => {
      const { options, parts } = ui();
      const vertical = options.orientation === 'vertical';
      return (
        <FlexOrderedList
          {...mergePartProps<FlexProps<'ol'>>(
            {
              ...parts.root,
              direction: vertical ? 'column' : 'row',
              gap: vertical ? 'lg' : 'sm',
            },
            rest,
          )}
          data-orientation={options.orientation}
        >
          {items.map((item, index) => {
            const state: StepState =
              item.status ??
              (index < current ? 'complete' : index === current ? 'current' : 'upcoming');
            const own = typeof propsItem === 'function' ? propsItem(item, index) : propsItem;
            // 各步的状态不同：按这一步的状态取部件层
            const s = ui({ state }).parts;
            const content = [
              <span {...mergeAttrs<'span'>(s.indicator, propsIndicator, { 'aria-hidden': true })}>
                {state === 'complete' ? (
                  <Icon icon={Check} />
                ) : state === 'error' ? (
                  <Icon icon={statusIcons.danger} />
                ) : item.icon ? (
                  <Icon icon={item.icon} />
                ) : (
                  index + 1
                )}
              </span>,
              <span {...mergeAttrs<'span'>(s.text, propsText)}>
                <span {...mergeAttrs<'span'>(s.title, propsTitle)}>
                  {item.title}
                  {/* 当前步骤由 aria-current 念出，其余的状态补一句文字：不只靠颜色与图标 */}
                  {state !== 'current' && <VisuallyHidden>{lang.stepState(state)}</VisuallyHidden>}
                </span>
                {item.description != null && (
                  <span {...mergeAttrs<'span'>(s.description, propsDescription)}>
                    {item.description}
                  </span>
                )}
              </span>,
            ];
            // 出错的步骤也要能点回去改
            const reachable = (state === 'complete' || state === 'error') && !item.disabled;
            const link = reachable && item.href != null;
            const button = reachable && !link && navigable;
            return (
              <li
                key={item.key ?? index}
                {...mergeAttrs<'li'>(s.item, own, {
                  'aria-current': state === 'current' ? 'step' : undefined,
                })}
                data-state={state}
              >
                {link ? (
                  <a
                    {...mergeAttrs<'a'>(
                      {
                        ...s.trigger,
                        sx: [s.trigger.sx, stepsStyles.link, focusRingStyles.visible],
                      },
                      propsTrigger,
                      {
                        href: router.href(item.href!),
                        onClick: (event: MouseEvent) => router.onClick(event, item.href!),
                      },
                    )}
                  >
                    {content}
                  </a>
                ) : button ? (
                  <ButtonBase
                    {...mergePartProps<ButtonBaseProps>(s.trigger, propsTrigger, {
                      onClick: () => (current = index),
                    })}
                  >
                    {content}
                  </ButtonBase>
                ) : (
                  content
                )}
                {index < items.length - 1 && (
                  <span
                    {...mergeAttrs<'span'>(s.connector, propsConnector, { 'aria-hidden': true })}
                  />
                )}
              </li>
            );
          })}
        </FlexOrderedList>
      );
    };
  },
);
