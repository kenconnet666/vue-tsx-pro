/**
 * 画布的缩放按钮：缩小、当前比例（点击回到原大）、放大、适应画布。放在 Diagram 的 overlay 里，从 DiagramContext 拿控制器：
 *
 *   <Diagram overlay={<DiagramControls />} … />
 *
 * 一组按钮是一个工具栏（Toolbar）：整组占一个 Tab 位置，组内用方向键移动。到了缩放上限、下限时对应的按钮不可用。
 * 部件见 diagramControlsRecipe（createUi / Provider 的 components.DiagramControls 按它定制）。
 */
import { Scan, ZoomIn, ZoomOut } from '@lucide/icons';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { Button, type ButtonProps } from '../base/Button';
import { IconButton, type IconButtonProps } from '../base/IconButton';
import { useComponent } from '../config/components';
import { useMessages } from '../config/lang/messages';
import { Toolbar, type ToolbarProps } from '../navigation/Toolbar';
import { mergePartProps } from '../utils/props';
import { DiagramContext } from './Diagram';
import { diagramMessages } from './messages';

/** 缩放按钮放在画布的哪个角 */
export interface DiagramControlsPlacements {
  /** 左下（从右到左时右下），默认 */
  'bottom-start': unknown;
  /** 右下 */
  'bottom-end': unknown;
  /** 左上 */
  'top-start': unknown;
  /** 右上 */
  'top-end': unknown;
}

/** DiagramControls 的选项：可以在 createUi / Provider 的 components.DiagramControls.defaults 里统一设置 */
export interface DiagramControlsOptions {
  /**
   * 放在画布的哪个角
   * @default 'bottom-start'
   */
  placement?: keyof DiagramControlsPlacements;
}

/** 未声明的属性落到工具栏（Toolbar）上 */
export interface DiagramControlsProps extends Partial<ToolbarProps>, DiagramControlsOptions {
  /** 每个图标按钮的部件属性 */
  propsButton?: Partial<IconButtonProps>;
  /** 比例按钮的部件属性 */
  propsLevel?: Partial<ButtonProps>;
}

/**
 * 缩放按钮的配方：部件 root（工具栏）、button（图标按钮）、level（比例按钮）；档位 placement（放在哪个角）。
 * 三个部件各是 Toolbar、IconButton、Button：只给它们样式，部件标记保留它们自己的
 */
export const diagramControlsRecipe = css.recipe({
  name: 'DiagramControls',
  parts: ['root', 'button', 'level'],
  base: {
    root: {
      position: 'absolute',
      pointerEvents: 'auto',
      gap: '_xxs',
      padding: '_xxs',
      backgroundColor: '_surface',
      borderWidth: '_xs',
      borderStyle: 'solid',
      borderColor: '_border',
      borderRadius: '_md',
      boxShadow: '_sm',
    },
    button: {},
    // 比例的数字等宽，缩放时按钮不跟着变宽
    level: { minWidth: '3.5em', fontVariantNumeric: 'tabular-nums' },
  },
  variants: {
    placement: {
      'bottom-start': { root: { insetBlockEnd: '_space.sm', insetInlineStart: '_space.sm' } },
      'bottom-end': { root: { insetBlockEnd: '_space.sm', insetInlineEnd: '_space.sm' } },
      'top-start': { root: { insetBlockStart: '_space.sm', insetInlineStart: '_space.sm' } },
      'top-end': { root: { insetBlockStart: '_space.sm', insetInlineEnd: '_space.sm' } },
    },
  },
});

/** 缩放按钮的部件（createUi / Provider 的 components.DiagramControls.styles 按它定制） */
export type DiagramControlsPart = (typeof diagramControlsRecipe.parts)[number];

/** 画布的缩放按钮 */
export const DiagramControls = _component(
  ({ placement, propsButton, propsLevel, ...rest }: DiagramControlsProps) => {
    const diagram = DiagramContext.inject();
    const messages = useMessages('diagram', diagramMessages);
    const ui = useComponent(diagramControlsRecipe, () => ({ placement }), {
      placement: 'bottom-start',
    });
    const button = (props: IconButtonProps) =>
      mergePartProps<IconButtonProps>(
        { variant: 'ghost', size: 'sm', sx: ui().parts.button.sx, ...props },
        propsButton,
      );
    return () => {
      const percent = Math.round(diagram.scale * 100);
      const s = ui().parts;
      return (
        <Toolbar
          {...mergePartProps<ToolbarProps>(
            { 'aria-label': messages.controls, sx: s.root.sx },
            rest,
          )}
        >
          <IconButton
            {...button({
              icon: ZoomOut,
              'aria-label': messages.zoomOut,
              disabled: !diagram.canZoomOut,
              onClick: () => diagram.zoomOut(),
            })}
          />
          <Button
            {...mergePartProps<ButtonProps>(
              {
                variant: 'ghost',
                size: 'sm',
                sx: s.level.sx,
                'aria-label': messages.zoomLevel(percent),
                onClick: () => diagram.zoomTo(1),
              },
              propsLevel,
            )}
          >
            {percent}%
          </Button>
          <IconButton
            {...button({
              icon: ZoomIn,
              'aria-label': messages.zoomIn,
              disabled: !diagram.canZoomIn,
              onClick: () => diagram.zoomIn(),
            })}
          />
          <IconButton
            {...button({ icon: Scan, 'aria-label': messages.fit, onClick: () => diagram.fit() })}
          />
        </Toolbar>
      );
    };
  },
);
