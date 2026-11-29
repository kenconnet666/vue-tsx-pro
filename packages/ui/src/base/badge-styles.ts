/**
 * Badge 与 Tag 共用的外观（配方）：样式 × 色调取共用的色表（组合档位，statusToneCompound）；字号、圆角是共用的档位。
 */
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { fontSizeStyles, type TextSize } from '../utils/style/typography';
import { radiusStyles, variantOf, type Radius } from '../utils/style/styles';
import {
  statusToneBorderStyles,
  statusToneCompound,
  type StatusTone,
  type StatusVariant,
} from '../utils/style/tone-styles';

/** Badge、Tag 的外观选项 */
export interface BadgeOptions {
  /** 样式，默认 soft */
  variant?: StatusVariant;
  /** 色调，默认 neutral */
  tone?: StatusTone;
  /** 字号档位，默认 sm；表格、密集列表里可以用 xs */
  size?: TextSize;
  /** 圆角，默认 sm；表格、密集列表里的状态常用 none，与表格的直线对齐 */
  radius?: Radius;
}

/** 标记的配方：部件 root（外层）、dot（圆点）、label（文字） */
export const badgeRecipe = css.recipe({
  name: 'Badge',
  parts: ['root', 'dot', 'label'],
  base: {
    root: [
      statusToneBorderStyles.bordered,
      {
        boxSizing: 'border-box',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '_xs',
        paddingInline: '_sm',
        // 一行的高度：不随内容的图标、按钮撑高
        minHeight: '1.75em',
        fontWeight: '_medium',
        lineHeight: '_tight',
        whiteSpace: 'nowrap',
        verticalAlign: 'middle',
      },
    ],
    // 跟着文字色：soft、outline 是色调色，solid 是反白
    dot: {
      flexShrink: 0,
      width: '0.5em',
      height: '0.5em',
      borderRadius: '_full',
      backgroundColor: 'currentColor',
    },
    // 文字按大写字母高度与基线裁掉行框上下多余的部分，再由外层 flex 居中：字形的视觉中心落在框的中线上。
    // 不裁时行框按字体的上下度量居中，数字与英文看着往下坠，字号越大越明显（实测：size=lg 低约 1.3px）。
    // 放在里层 span：text-box 只作用于块容器，flex 容器里的匿名文字管不到；不支持的浏览器照旧
    label: { minWidth: 0, textBox: 'trim-both cap alphabetic' },
  },
  variants: {
    variant: { solid: {}, soft: {}, surface: {}, outline: {} },
    tone: { neutral: {}, accent: {}, info: {}, success: {}, warning: {}, danger: {} },
    size: variantOf(fontSizeStyles, 'root'),
    radius: variantOf(radiusStyles, 'root'),
  },
  // 样式 × 色调取共用的色表（中性色的实底是反色表面）
  compound: statusToneCompound(['root']),
  defaults: { variant: 'soft', tone: 'neutral', size: 'sm', radius: 'sm' },
});

/** 标记的部件（createUi / Provider 的 components.Badge.styles 按它定制） */
export type BadgePart = (typeof badgeRecipe.parts)[number];
