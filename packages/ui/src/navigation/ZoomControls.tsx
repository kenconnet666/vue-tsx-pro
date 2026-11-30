/**
 * 一组缩放按钮（Toolbar）：缩小、当前比例、放大，可以再加一个“适应”。画布、地图、网络图、图片预览里平移缩放的内容用它，
 * 给键盘与读屏用户一个不靠滚轮、手势的缩放入口。
 *
 *   const view = usePanZoom({ … });
 *   <ZoomControls
 *     scale={view.scale}
 *     onZoomIn={() => view.zoomIn()}
 *     onZoomOut={() => view.zoomOut()}
 *     onReset={() => view.zoomTo(1)}       给了就能点比例回到原大；不给时比例只是文字
 *     onFit={() => view.reset()}           给了才有“适应”按钮
 *   />
 *
 * 整组占一个 Tab 位置，组内用方向键移动（Toolbar）。canZoomIn、canZoomOut 为 false 时对应的按钮不可用（到了上限、下限）。
 * 比例按钮的读屏名称是“缩放 150%，点击回到原大”（语言包的 zoomLevel）；名字都可以用 labels 换掉。
 * 部件见 zoomControlsRecipe（createUi / Provider 的 components.ZoomControls 按它定制：画布、地图、网络图、图片预览的缩放按钮一起变）。
 */
import { Maximize, Minus, Plus } from '@lucide/icons';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { Button, type ButtonProps } from '../base/Button';
import type { IconData } from '../base/Icon';
import { IconButton, type IconButtonProps } from '../base/IconButton';
import { useComponent } from '../config/components';
import { useLang } from '../config/context';
import { mergeAttrs, mergePartProps } from '../utils/props';
import type { TextSize } from '../utils/style/typography';
import { Toolbar, type ToolbarProps } from './Toolbar';

/** ZoomControls 的选项：可以在 createUi / Provider 的 components.ZoomControls.defaults 里统一设置 */
export interface ZoomControlsOptions {
  /**
   * 按钮的字号档位
   * @default 'sm'
   */
  size?: TextSize;
  /**
   * 显示当前比例
   * @default true
   */
  showLevel?: boolean;
}

/** 按钮的读屏名称：不写的取语言包 */
export interface ZoomControlsLabels {
  /** 放大 */
  zoomIn?: string;
  /** 缩小 */
  zoomOut?: string;
  /** 适应 */
  fit?: string;
  /** 当前比例（百分数）的按钮 */
  level?: (percent: number) => string;
  /** 整组的名称 */
  group?: string;
}

/** 未声明的属性落到工具栏（Toolbar）上 */
export interface ZoomControlsProps extends Partial<ToolbarProps>, ZoomControlsOptions {
  /** 当前比例：1 是原大 */
  scale: number;
  /** 还能放大，默认 true；false 时放大按钮不可用 */
  canZoomIn?: boolean;
  /** 还能缩小，默认 true；false 时缩小按钮不可用 */
  canZoomOut?: boolean;
  /** 点了放大 */
  onZoomIn: () => void;
  /** 点了缩小 */
  onZoomOut: () => void;
  /** 点了比例：回到原大；不写时比例只是文字（对读屏隐藏，比例由放大、缩小后的内容体现） */
  onReset?: () => void;
  /** 点了“适应”（把全部内容放进视口）；不写时没有这个按钮 */
  onFit?: () => void;
  /** “适应”按钮的图标，默认 Maximize */
  fitIcon?: IconData;
  /** 按钮的读屏名称 */
  labels?: ZoomControlsLabels;
  /** 每个图标按钮的部件属性 */
  propsButton?: Partial<IconButtonProps>;
  /** 比例按钮（写了 onReset 时）的部件属性 */
  propsLevel?: Partial<ButtonProps>;
}

/**
 * 缩放按钮的配方：部件 root（工具栏）、button（图标按钮）、level（比例）。
 * 三个部件各是 Toolbar、IconButton、Button：只给它们样式，部件标记保留它们自己的
 */
export const zoomControlsRecipe = css.recipe({
  name: 'ZoomControls',
  parts: ['root', 'button', 'level'],
  base: {
    root: { gap: '_xxs' },
    button: {},
    // 比例的数字等宽，缩放时按钮不跟着变宽
    level: { minWidth: '3.5em', fontVariantNumeric: 'tabular-nums' },
  },
  variants: {
    // 不能点时是一段文字：居中、次要色
    static: {
      true: {
        level: {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '_textMuted',
        },
      },
      false: {},
    },
  },
});

/** 缩放按钮的部件（createUi / Provider 的 components.ZoomControls.styles 按它定制） */
export type ZoomControlsPart = (typeof zoomControlsRecipe.parts)[number];

/** 一组缩放按钮：缩小、比例、放大、适应 */
export const ZoomControls = _component(
  ({
    scale,
    canZoomIn = true,
    canZoomOut = true,
    onZoomIn,
    onZoomOut,
    onReset,
    onFit,
    fitIcon = Maximize,
    labels,
    size,
    showLevel,
    propsButton,
    propsLevel,
    ...rest
  }: ZoomControlsProps) => {
    const lang = useLang();
    const ui = useComponent(zoomControlsRecipe, () => ({ size, showLevel }), {
      size: 'sm',
      showLevel: true,
    });
    return () => {
      const { options, parts: s } = ui();
      const percent = Math.round(scale * 100);
      const button = (props: IconButtonProps) =>
        mergePartProps<IconButtonProps>(
          { variant: 'ghost', tone: 'neutral', size: options.size, sx: s.button.sx, ...props },
          propsButton,
        );
      const level = !options.showLevel ? null : onReset ? (
        <Button
          {...mergePartProps<ButtonProps>(
            {
              variant: 'ghost',
              tone: 'neutral',
              size: options.size,
              sx: s.level.sx,
              'aria-label': (labels?.level ?? lang.zoomLevel)(percent),
              onClick: onReset,
            },
            propsLevel,
          )}
        >
          {percent}%
        </Button>
      ) : (
        // 不能点时只是给眼睛看的比例：不参与方向键，读屏不念
        <span {...mergeAttrs<'span'>(ui({ static: true }).parts.level, { 'aria-hidden': 'true' })}>
          {percent}%
        </span>
      );
      return (
        <Toolbar
          {...mergePartProps<ToolbarProps>(
            { 'aria-label': labels?.group ?? lang.zoomControls, sx: s.root.sx },
            rest,
          )}
        >
          <IconButton
            {...button({
              icon: Minus,
              'aria-label': labels?.zoomOut ?? lang.zoomOut,
              disabled: !canZoomOut,
              onClick: onZoomOut,
            })}
          />
          {level}
          <IconButton
            {...button({
              icon: Plus,
              'aria-label': labels?.zoomIn ?? lang.zoomIn,
              disabled: !canZoomIn,
              onClick: onZoomIn,
            })}
          />
          {onFit && (
            <IconButton
              {...button({
                icon: fitIcon,
                'aria-label': labels?.fit ?? lang.chartZoomFit,
                onClick: onFit,
              })}
            />
          )}
        </Toolbar>
      );
    };
  },
);
