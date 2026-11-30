/**
 * 画布的缩放按钮：缩小、当前比例（点击回到原大）、放大、适应画布。放在 Diagram 的 overlay 里，从 DiagramContext 拿控制器：
 *
 *   <Diagram overlay={<DiagramControls />} … />
 *
 * 按钮是 ZoomControls（一个工具栏：整组占一个 Tab 位置，组内用方向键移动），到了缩放上限、下限时对应的按钮不可用。
 * 这里只管放在哪个角、浮起来的面板样子；按钮的样子跟着 components.ZoomControls。
 * 部件见 diagramControlsRecipe（createUi / Provider 的 components.DiagramControls 按它定制）。
 */
import { Scan } from '@lucide/icons';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { surfaceStyles } from '../utils/style/styles';
import type { ButtonProps } from '../base/Button';
import type { IconButtonProps } from '../base/IconButton';
import { useComponent } from '../config/components';
import { useMessages } from '../config/lang/messages';
import { ZoomControls, type ZoomControlsProps } from '../navigation/ZoomControls';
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

/** 未声明的属性落到缩放按钮（ZoomControls 的工具栏）上 */
export interface DiagramControlsProps
  extends
    Partial<
      Omit<ZoomControlsProps, 'scale' | 'onZoomIn' | 'onZoomOut' | 'propsButton' | 'propsLevel'>
    >,
    DiagramControlsOptions {
  /** 每个图标按钮的部件属性 */
  propsButton?: Partial<IconButtonProps>;
  /** 比例按钮的部件属性 */
  propsLevel?: Partial<ButtonProps>;
}

/**
 * 画布缩放按钮的配方：部件 root（浮在画布角上的面板）、button、level（叠在 ZoomControls 的同名部件之后）；
 * 档位 placement（放在哪个角）。都只给样式，标记是 ZoomControls 里 Toolbar、IconButton、Button 自己的
 */
export const diagramControlsRecipe = css.recipe({
  name: 'DiagramControls',
  parts: ['root', 'button', 'level'],
  base: {
    root: [
      surfaceStyles.floating,
      { position: 'absolute', pointerEvents: 'auto', padding: '_xxs' },
    ],
    button: {},
    level: {},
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
    return () => {
      const s = ui().parts;
      return (
        <ZoomControls
          {...mergePartProps<Partial<ZoomControlsProps>>(
            {
              sx: s.root.sx,
              fitIcon: Scan,
              labels: {
                group: messages.controls,
                zoomIn: messages.zoomIn,
                zoomOut: messages.zoomOut,
                fit: messages.fit,
                level: messages.zoomLevel,
              },
              propsButton: mergePartProps<Partial<IconButtonProps>>(
                { sx: s.button.sx },
                propsButton,
              ),
              propsLevel: mergePartProps<Partial<ButtonProps>>({ sx: s.level.sx }, propsLevel),
            },
            rest,
          )}
          scale={diagram.scale}
          canZoomIn={diagram.canZoomIn}
          canZoomOut={diagram.canZoomOut}
          onZoomIn={() => diagram.zoomIn()}
          onZoomOut={() => diagram.zoomOut()}
          onReset={() => diagram.zoomTo(1)}
          onFit={() => diagram.fit()}
        />
      );
    };
  },
);
