/**
 * 图标：渲染 Lucide 格式的图标数据。使用方安装 @lucide/icons 后按名导入（可摇树）：
 *
 *   <Icon icon={Search} />                  装饰性：对读屏隐藏
 *   <Icon icon={Trash} aria-label="删除" />  有名称：role="img"
 *
 * 自定义图标按同一格式写 `{ size?, node: [[标签, 属性, 子节点?], …] }` 即可。
 */
import type { LucideIconData } from '@lucide/icons';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { onMounted, watch } from 'vue';
import { useComponent } from '../config/components';
import { setValues, useAnimate } from '../utils/motion/animation';
import { mergeAttrs, type PartProps } from '../utils/props';
import {
  fontSizeStyles,
  toneStyles,
  type TextSize,
  type TextTone,
} from '../utils/style/typography';

/** 图标数据：Lucide 的标准格式 */
export type IconData = LucideIconData;

/** 绘制与无障碍相关的属性由组件管理 */
export type IconManaged =
  | 'viewBox'
  | 'fill'
  | 'stroke'
  | 'stroke-width'
  | 'stroke-linecap'
  | 'stroke-linejoin'
  | 'role'
  | 'aria-hidden';

/** Icon 的外观选项：可以在 createUi / Provider 的 components.Icon.defaults 里统一设置 */
export interface IconOptions {
  /** 不写时为 1em，跟随所在文字；档位对应主题字号，数字为像素 */
  size?: TextSize | number;
  /** 色调（状态图标：成功、警告…）；不写时跟随文字颜色 */
  tone?: TextTone;
  /** 线宽（24 格画布上的单位），默认取主题的 strokeWidths.md */
  strokeWidth?: number;
}

/** 未声明的属性落到 svg 上；传了 aria-label 或 aria-labelledby 才对读屏可见 */
export interface IconProps extends PartProps<'svg', IconManaged>, IconOptions {
  /** 图标数据：`import { Search } from '@lucide/icons'` */
  icon: IconData;
  /** 从右到左排版时水平翻转：箭头、chevron 这类有方向的图标 */
  flipInRtl?: boolean;
  /**
   * 描线动画（一笔画出）：挂载时为 true 就在挂载时播，之后每次由 false 变为 true 再播（
   * 时长取主题，减少动态效果时直接画好）。要在挂载时就给出（true / false），不给的图标不建动画
   */
  draw?: boolean;
}

/**
 * 图标的配方：部件 root（svg）。色调、字号档位来自共用的 toneStyles、fontSizeStyles，排在配方之前，
 * createUi / Provider 的 components.Icon.styles 能盖过它们
 */
export const iconRecipe = css.recipe({
  name: 'Icon',
  parts: ['root'],
  base: {
    root: {
      width: '1em',
      height: '1em',
      flexShrink: 0,
      // 与文字基线对齐
      verticalAlign: '-0.125em',
      // 写成 CSS 而不是 stroke-width 属性：主题能统一调整，子元素照常继承
      strokeWidth: '_md',
    },
  },
});

/** 图标的部件（createUi / Provider 的 components.Icon.styles 按它定制） */
export type IconPart = (typeof iconRecipe.parts)[number];

/** Icon 的状态样式：flip（从右到左时翻转） */
export const iconStyles = css.create({
  flip: { transform: { default: null, _rtl: 'scaleX(-1)' } },
});

/** 图标（svg）：渲染 Lucide 格式的图标数据；不传 aria-label 时是装饰性的，对读屏隐藏 */
export const Icon = _component(
  ({ icon, size, tone, strokeWidth, flipInRtl = false, draw, ...rest }: IconProps) => {
    const ui = useComponent(iconRecipe, () => ({ size, tone, strokeWidth }));
    let svg = _state.raw<SVGSVGElement | null>(null);
    // 大多数图标不描线：不给 draw 时不建监听与动画
    if (_untrack(draw) !== undefined)
      useDraw(
        () => svg,
        () => draw === true,
      );
    return () => {
      const labelled = rest['aria-label'] != null || rest['aria-labelledby'] != null;
      const { options, parts: s } = ui();
      return (
        <svg
          {...mergeAttrs<'svg'>(
            {
              ...s.root,
              sx: [
                typeof options.size === 'string' && fontSizeStyles[options.size],
                options.tone && toneStyles[options.tone],
                s.root.sx,
                flipInRtl && iconStyles.flip,
              ],
            },
            rest,
            {
              style: {
                fontSize: typeof options.size === 'number' ? `${options.size}px` : undefined,
                strokeWidth: options.strokeWidth,
              },
              viewBox: viewBox(icon),
              fill: 'none',
              stroke: 'currentColor',
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
              role: labelled ? 'img' : undefined,
              'aria-hidden': labelled ? undefined : 'true',
              ref: _toRef(svg),
            },
          )}
          innerHTML={iconMarkup(icon)}
        />
      );
    };
  },
);

/** 描线：draw 变为 true（含挂载时）就从无到有画出每一笔 */
function useDraw(element: () => SVGSVGElement | null, draw: () => boolean) {
  const animate = useAnimate();
  const pen = { progress: 0 };
  const play = () => {
    const svg = element();
    if (!svg || !draw()) return;
    const strokes = [...svg.children] as SVGGeometryElement[];
    // 路径长度统一成 1：虚线直接写比例，不用量每一笔有多长
    for (const stroke of strokes) stroke.setAttribute('pathLength', '1');
    const paint = () => {
      for (const stroke of strokes) {
        stroke.style.strokeDasharray = `${pen.progress} 1`;
        // 圆头的线长度为 0 时还会画出一个点
        stroke.style.strokeLinecap = pen.progress > 0 ? '' : 'butt';
      }
    };
    // 先擦掉再画：挂载时在浏览器绘制前就擦掉，不会先闪一下完整的图标
    setValues(pen, { progress: 0 });
    paint();
    void animate(
      pen,
      { progress: 1, onUpdate: paint },
      { duration: 'xl', ease: 'enter', scope: svg },
    ).then(() => {
      for (const stroke of strokes) {
        stroke.removeAttribute('pathLength');
        stroke.style.removeProperty('stroke-dasharray');
        stroke.style.removeProperty('stroke-linecap');
      }
    });
  };
  onMounted(play);
  watch(draw, play, { flush: 'post' });
}

/** Lucide 图标默认画在 24×24 的画布上；自定义图标可以给出自己的 size 或 width / height */
function viewBox(icon: IconData) {
  const width = icon.width ?? icon.size ?? 24;
  const height = icon.height ?? icon.size ?? 24;
  return `0 0 ${width} ${height}`;
}

/** Lucide 图标数据里的一个节点：[标签, 属性, 子节点] */
export type IconNode = IconData['node'][number];

const markupCache = new WeakMap<IconData, string>();

/**
 * 图标的子元素（path、circle…）拼成的 SVG 标记，按图标数据缓存，作为 svg 的 innerHTML。
 * 不为每条路径建虚拟节点：一千个图标挂载 39ms → 19ms，按钮、菜单项、勾选框里都有图标
 */
export function iconMarkup(icon: IconData): string {
  let markup = markupCache.get(icon);
  if (markup === undefined) markupCache.set(icon, (markup = icon.node.map(nodeMarkup).join('')));
  return markup;
}

function nodeMarkup([tag, attrs, children]: IconNode): string {
  if (!/^[a-z][a-z0-9-]*$/i.test(tag)) throw new Error(`图标数据里的标签名不合法：${tag}`);
  // 节点里的 key 是给虚拟节点用的，不是 SVG 属性
  const attributes = Object.entries(attrs)
    .filter(([name]) => name !== 'key')
    .map(([name, value]) => ` ${name}="${escapeAttribute(String(value))}"`)
    .join('');
  return `<${tag}${attributes}>${children?.map(nodeMarkup).join('') ?? ''}</${tag}>`;
}

const escapeAttribute = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
