/**
 * 水印：在内容上（或整页）铺满斜着的文字或图片，截图、拍屏时能看出来源（查看人、时间、密级）。
 *
 *   <Watermark content={['林小满', '2026-10-24']}>{report}</Watermark>
 *   <Watermark content="内部资料" fullscreen />                       整页
 *   <Watermark image="/logo.svg" width={120} height={40}>…</Watermark>
 *
 * 用 canvas 画一格（按设备像素比放大，高分屏不糊），作为一层盖在内容上的平铺：pointer-events: none，
 * 不挡点击与选择；aria-hidden，读屏不念。文字水印的 canvas 只画形状、作为遮罩（mask），颜色是那一层的背景色：
 * 默认取主题的次要文字色并调淡，切换亮色、暗色主题时跟着变、不必重画；color 可以写任何 CSS 颜色（也可以是变量）。
 * 图片水印按原图的颜色平铺。
 * 只是提示性的：前端的水印删得掉，真正的保密要靠服务端（导出时打水印、权限）。
 * 部件见 watermarkRecipe（createUi / Provider 的 components.Watermark 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { onMounted, watch, type VNodeChild } from 'vue';
import { mergeAttrs, type PartProps } from '../../utils/props';
import { layerStyles } from '../../utils/style/styles';
import { useComponent } from '../../config/components';
import { t } from '../../config/theme/tokens';

/** Watermark 的选项：可以在 createUi / Provider 的 components.Watermark.defaults 里统一设置（全站统一的水印样式） */
export interface WatermarkOptions {
  /**
   * 旋转角度（度）
   * @default -22
   */
  rotate?: number;
  /**
   * 每格之间的空隙 [横, 竖]（px）
   * @default [120, 100]
   */
  gap?: readonly [number, number];
  /**
   * 字号（px）
   * @default 14
   */
  fontSize?: number;
  /**
   * 文字的颜色（任何 CSS 颜色，包括变量）；不写时是主题的次要文字色调淡，跟着亮色、暗色主题变。图片水印不用它
   */
  color?: string;
}

/** 未声明的属性落到外层 div 上 */
export interface WatermarkProps extends PartProps<'div'>, WatermarkOptions {
  /** 文字：一行写字符串，多行写数组（姓名、日期） */
  content?: string | readonly string[];
  /** 图片地址：给了就画图片（同源或允许跨域的图片），不画文字 */
  image?: string;
  /** 图片的宽（px），默认 120 */
  width?: number;
  /** 图片的高（px），默认 40 */
  height?: number;
  /** 盖住整页（position: fixed），而不只是包着的内容 */
  fullscreen?: boolean;
  /** 水印那一层的部件属性 */
  propsLayer?: PartProps<'div'>;
  children?: VNodeChild;
}

/** 水印的配方：部件 root（包着内容）、layer（水印那一层）；档位：fullscreen（盖住整页）、kind（文字还是图片） */
export const watermarkRecipe = css.recipe({
  name: 'Watermark',
  parts: ['root', 'layer'],
  base: {
    root: { position: 'relative' },
    layer: [
      layerStyles.overlay,
      // Windows 高对比下系统会去掉背景图：水印本来就是装饰，不需要
      { zIndex: 9, forcedColorAdjust: 'auto' },
    ],
  },
  variants: {
    fullscreen: { true: { layer: { position: 'fixed', zIndex: '_watermark' } }, false: {} },
    // 文字：画好的一格是遮罩，颜色是这一层的背景色（主题的次要文字色调淡）；图片：原图平铺
    kind: {
      text: {
        layer: {
          backgroundColor: `color-mix(in srgb, ${t.colors.textMuted} 22%, transparent)`,
          // 一格还没画好时整层遮住，不然先闪一下整片底色
          maskImage: 'linear-gradient(transparent, transparent)',
          maskRepeat: 'repeat',
        },
      },
      image: { layer: { backgroundRepeat: 'repeat' } },
    },
  },
});

/** 水印的部件（createUi / Provider 的 components.Watermark.styles 按它定制） */
export type WatermarkPart = (typeof watermarkRecipe.parts)[number];

/** 水印那一层的平铺（data URL 与一格的大小）：文字是遮罩、图片是背景；给了 color 时换掉背景色 */
const watermarkTileStyles = css.create({
  mask: (url: string, size: string) => ({ maskImage: url, maskSize: size }),
  image: (url: string, size: string) => ({ backgroundImage: url, backgroundSize: size }),
  color: (color: string) => ({ backgroundColor: color }),
});

/** 水印：一层不挡操作的平铺文字或图片 */
export const Watermark = _component(
  ({
    content,
    image,
    width = 120,
    height = 40,
    rotate,
    gap,
    fontSize,
    color,
    fullscreen = false,
    propsLayer,
    children,
    ...rest
  }: WatermarkProps) => {
    // 一格的图（data URL）与它在页面上的大小（CSS px）
    let tile = _state<{ url: string; width: number; height: number } | null>(null);
    const ui = useComponent(watermarkRecipe, () => ({ rotate, gap, fontSize, color }), {
      rotate: -22,
      gap: [120, 100],
      fontSize: 14,
    });

    let drawing = 0;

    /**
     * 画一块平铺单元：两行两列的格子里斜对角各画一份（同 antd），平铺后相邻两行错开半格，铺得匀；
     * 每份居中、旋转，四周留出 gap 的一半
     */
    async function draw() {
      if (typeof document === 'undefined') return;
      const current = ++drawing;
      const { rotate, gap, fontSize } = ui().options;
      const ratio = window.devicePixelRatio || 1;
      const lines = typeof content === 'string' ? [content] : [...(content ?? [])];
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (!context) return;
      const font = `${fontSize}px sans-serif`;
      context.font = font;
      const lineHeight = fontSize * 1.4;
      const [contentWidth, contentHeight] = image
        ? [width, height]
        : [
            Math.max(1, ...lines.map((line) => context.measureText(line).width)),
            lines.length * lineHeight,
          ];
      const cellWidth = contentWidth + gap[0];
      const cellHeight = contentHeight + gap[1];
      let picture: HTMLImageElement | undefined;
      if (image) {
        picture = new Image();
        picture.crossOrigin = 'anonymous';
        picture.src = image;
        await picture.decode().catch(() => undefined);
        // 等图片时参数又变了：交给后一次
        if (current !== drawing) return;
      }
      canvas.width = cellWidth * 2 * ratio;
      canvas.height = cellHeight * 2 * ratio;
      context.scale(ratio, ratio);
      // canvas 的尺寸改过之后要重新设字体；文字画成不透明的形状（做遮罩，颜色交给 CSS）
      context.font = font;
      context.fillStyle = '#000';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      for (const [x, y] of [
        [cellWidth / 2, cellHeight / 2],
        [cellWidth * 1.5, cellHeight * 1.5],
      ] as const) {
        context.save();
        context.translate(x, y);
        context.rotate((rotate * Math.PI) / 180);
        if (picture?.naturalWidth)
          context.drawImage(picture, -width / 2, -height / 2, width, height);
        else if (!image)
          lines.forEach((line, index) =>
            context.fillText(line, 0, (index - (lines.length - 1) / 2) * lineHeight),
          );
        context.restore();
      }
      tile = { url: canvas.toDataURL(), width: cellWidth * 2, height: cellHeight * 2 };
    }

    onMounted(() => void draw());
    // 颜色不进 canvas：只改颜色不重画
    watch(
      () => {
        const { rotate, gap, fontSize } = ui().options;
        return [content, image, width, height, rotate, gap, fontSize];
      },
      () => void draw(),
      {
        deep: true,
      },
    );

    return () => {
      const kind = image ? 'image' : 'text';
      const { options, parts: s } = ui({ fullscreen, kind });
      const size = tile && `${tile.width}px ${tile.height}px`;
      const layer = (
        <div
          aria-hidden="true"
          {...mergeAttrs<'div'>(
            {
              ...s.layer,
              sx: [
                s.layer.sx,
                tile &&
                  watermarkTileStyles[kind === 'image' ? 'image' : 'mask'](
                    `url(${tile.url})`,
                    size!,
                  ),
                kind === 'text' && !!options.color && watermarkTileStyles.color(options.color),
              ],
            },
            propsLayer,
          )}
          data-watermark=""
        />
      );
      // 整页且没有包着内容：只渲染那一层
      if (fullscreen && children == null) return layer;
      return (
        <div {...mergeAttrs<'div'>(s.root, rest)}>
          {children}
          {layer}
        </div>
      );
    };
  },
);
