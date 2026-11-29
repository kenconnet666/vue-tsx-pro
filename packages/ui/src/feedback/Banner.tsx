/**
 * 横幅：贴着页面（或区域）顶部的一行通栏通知，系统维护、试用到期、新功能上线、只读模式这类整页都相关的消息。
 *
 *   <Banner tone="warning" title="系统维护" action={<Link href="/notice">查看详情</Link>} onClose={hide}>
 *     今晚 22:00–23:00 暂停服务
 *   </Banner>
 *
 * 和 Alert 的分工：Alert 放在内容里、说明某一块的状态，可以有多行正文；Banner 占满宽度、一行说完，内容居中，
 * 没有圆角，放在页面最上方（AppShell 的顶栏之上或之下）。实底（solid）最醒目，用于必须先看到的消息。
 * 关闭时先离场再报告 onClose（useDismissible），使用方移除并记住“已关闭”；没移除就重新出现。
 * 页面加载时就在的横幅不播报；运行中才出现的用 live（同 Alert）。
 * 部件见 bannerRecipe（createUi / Provider 的 components.Banner 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { CloseButton, type PresetIconButtonProps } from '../base/CloseButton';
import { Icon, type IconData, type IconProps } from '../base/Icon';
import { hasContent, mergeAttrs, mergePartProps, mergeProps, type PartProps } from '../utils/props';
import { useDismissible } from '../utils/motion/presence';
import { statusIcons, statusToneSx, type StatusTone } from '../utils/style/tone-styles';
import { presenceStyles } from '../utils/style/transitions';
import { fontSizeStyles, relativeFontSizeStyles, type TextSize } from '../utils/style/typography';
import type { AlertLives } from './Alert';
import { t } from '../config/theme/tokens';
import { useComponent } from '../config/components';
import { stateLayerStyles, variantOf } from '../utils/style/styles';

/** 横幅的样式 */
export interface BannerVariants {
  /** 浅色底（默认） */
  soft: unknown;
  /** 实底：最醒目，必须先看到的消息 */
  solid: unknown;
}

/** 角色由 live 决定；原生的 title 属性（悬停提示）让给标题 */
export type BannerManaged = 'role' | 'title';

/** Banner 的选项：可以在 createUi / Provider 的 components.Banner.defaults 里统一设置 */
export interface BannerOptions {
  /**
   * 色调
   * @default 'info'
   */
  tone?: StatusTone;
  /**
   * 样式
   * @default 'soft'
   */
  variant?: keyof BannerVariants;
  /** 字号档位，默认继承上下文字号 */
  size?: TextSize;
}

/** 未声明的属性落到外层 div 上 */
export interface BannerProps extends PartProps<'div', BannerManaged>, BannerOptions {
  /** 加粗的开头（“系统维护”），与正文在同一行 */
  title?: VNodeChild;
  /** 图标；不写时按色调选，false 不显示 */
  icon?: IconData | false;
  /** 正文后的操作（链接或小按钮） */
  action?: VNodeChild;
  /** 读屏播报方式，默认 off（同 Alert） */
  live?: keyof AlertLives;
  /** 给了就显示关闭按钮：先离场，离场结束再调用；使用方没移除时重新出现 */
  onClose?: () => void;
  /** 图标的部件属性 */
  propsIcon?: Partial<IconProps>;
  /** 文字区的部件属性 */
  propsContent?: PartProps<'div'>;
  /** 标题的部件属性 */
  propsTitle?: PartProps<'strong'>;
  /** 操作区的部件属性 */
  propsAction?: PartProps<'div'>;
  /** 关闭按钮的部件属性 */
  propsClose?: Partial<PresetIconButtonProps>;
  /** 正文 */
  children?: VNodeChild;
}

/**
 * 横幅的配方：部件 root、icon、content（标题与正文）、title（strong）、action、close。
 * 档位：字号、closable（没有关闭按钮时两边留白一样）；色调与样式叠在后面（同 Alert）
 */
export const bannerRecipe = css.recipe({
  name: 'Banner',
  parts: ['root', 'icon', 'content', 'title', 'action', 'close'],
  base: {
    // 内容居中、一行说完；窄屏时换行。关闭按钮贴在结束边，不参与居中
    root: {
      boxSizing: 'border-box',
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexWrap: 'wrap',
      columnGap: '_sm',
      rowGap: '_xs',
      width: '100%',
      paddingBlock: '_sm',
      paddingInlineStart: '_lg',
      paddingInlineEnd: `calc(${t.space.lg} + 2em)`,
      lineHeight: '_normal',
      textAlign: 'center',
    },
    icon: { flexShrink: 0 },
    content: { minWidth: 0 },
    title: { fontWeight: '_medium', marginInlineEnd: '_sm' },
    action: { flexShrink: 0, fontWeight: '_medium' },
    close: {
      position: 'absolute',
      insetInlineEnd: '_sm',
      insetBlockStart: '50%',
      translate: '0 -50%',
      color: 'inherit',
    },
  },
  variants: {
    size: variantOf(fontSizeStyles, 'root'),
    // 没有关闭按钮时两边留白一样
    closable: { true: {}, false: { root: { paddingInlineEnd: '_lg' } } },
  },
});

/** 横幅的部件（createUi / Provider 的 components.Banner.styles 按它定制） */
export type BannerPart = (typeof bannerRecipe.parts)[number];

const ROLES = { off: undefined, polite: 'status', assertive: 'alert' } as const;

/** 横幅：一行通栏通知，内容居中，可以关闭 */
export const Banner = _component(
  ({
    tone,
    variant,
    size,
    title,
    icon,
    action,
    live = 'off',
    onClose,
    propsIcon,
    propsContent,
    propsTitle,
    propsAction,
    propsClose,
    children,
    ...rest
  }: BannerProps) => {
    // 离场结束才交给使用方移除；使用方没移除时横幅重新出现
    const dismissible = useDismissible(() => onClose?.());
    const ui = useComponent(bannerRecipe, () => ({ tone, variant, size }), {
      tone: 'info',
      variant: 'soft',
    });
    return () => {
      const { options, parts: s } = ui({ closable: !!onClose });
      const { tone, variant } = options;
      const shownIcon = icon === false ? undefined : (icon ?? statusIcons[tone]);
      return (
        <div
          {...mergeAttrs<'div'>(
            {
              ...s.root,
              sx: [
                s.root.sx,
                presenceStyles.fade,
                statusToneSx(variant, tone),
                dismissible.dismissing && presenceStyles.leaving,
              ],
            },
            rest,
            { ref: dismissible.ref, role: ROLES[live] },
          )}
          data-tone={tone}
          data-state={dismissible.state}
        >
          {shownIcon && (
            <Icon {...mergePartProps<IconProps>({ icon: shownIcon, ...s.icon }, propsIcon)} />
          )}
          <div {...mergeAttrs<'div'>(s.content, propsContent)}>
            {hasContent(title) && (
              <strong {...mergeAttrs<'strong'>(s.title, propsTitle)}>{title}</strong>
            )}
            {children}
          </div>
          {hasContent(action) && <div {...mergeAttrs<'div'>(s.action, propsAction)}>{action}</div>}
          {onClose && (
            <CloseButton
              {...mergeProps<PresetIconButtonProps>(
                // 悬停、按下的底色取横幅的文字色（状态层）：彩色横幅上不是一块灰
                {
                  ...s.close,
                  sx: [stateLayerStyles.ghost, s.close.sx, relativeFontSizeStyles.sm],
                },
                propsClose,
                { onClick: dismissible.dismiss },
              )}
            />
          )}
        </div>
      );
    };
  },
);
