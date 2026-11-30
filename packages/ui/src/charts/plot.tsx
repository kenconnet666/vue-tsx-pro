/**
 * 绘图区的公共部分：量出绘图区的大小（ResizeObserver），SVG 图形的共用样式（网格、刻度文字、十字线、描边的标签、进场），
 * 坐标轴的刻度与网格线，跟着指针的提示框。各种图表在 ChartFrame 的绘图区里用它们画自己的 SVG。
 *
 *   const area = usePlotArea();
 *   <ChartFrame plotRef={area.ref} plot={area.ready && <svg width={area.width} height={area.height}>…</svg>} />
 *   chartAxis({ side: 'bottom', ticks, plot, grid: true })
 *   <ChartTooltipBox tip={tip} width={area.width} />
 *
 * 颜色、字号都是主题 tokens（切换主题不用重画）；动画的时长是 durations（“减少动态效果”时为 0）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import type { JSX } from '@zerodep-dev/vue-tsx-pro-tsx/jsx-runtime';
import { css, type SxStyles } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { textPresetStyles } from '../utils/style/typography';
import { inject, provide, shallowRef, watch, type InjectionKey, type VNodeChild } from 'vue';
import { visuallyHiddenStyles } from '../base/VisuallyHidden';
import { useComponent } from '../config/components';
import { partAttrs, type PartAttrs } from '../config/styles';
import { elementProps, mergeAttrs, type PartProps } from '../utils/props';
import { t } from '../config/theme/tokens';
import { tokenValue } from '../config/theme/theme';
import { estimateTextWidth, truncateText } from './text-size';
import { useEventListener } from '../utils/dom/event-listener';
import { useIntersectionObserver } from '../utils/dom/intersection';
import { useResizeObserver } from '../utils/dom/resize';
import { svgNumber } from '../utils/data/number';

/** 绘图区离视口多近就算看见了（px）：滚到之前先画好，进来时已经是画好的 */
const SEEN_MARGIN = 200;

/**
 * 绘图区进入过视口：之前不画，进来之后一直算看见（滚出去不拆掉）。一页很多图表时先画看得见的，
 * 其余的滚到附近再画（地图要投影几万个点、网络图要迭代布局）。在 setup 里调用，渲染时读返回的函数。
 * 挂上时就在视口附近的立即算看见（不等观察器的第一次回调；没有布局的测试环境里框都在原点，也算看见）；
 * 打印前全部画上；没有 IntersectionObserver 的环境当作看见了。
 */
export function usePlotSeen(plot: () => HTMLElement | null | undefined): () => boolean {
  const seen = shallowRef(typeof IntersectionObserver === 'undefined');
  const near = (element: Element) => {
    const box = element.getBoundingClientRect();
    return (
      box.top < window.innerHeight + SEEN_MARGIN &&
      box.bottom > -SEEN_MARGIN &&
      box.left < window.innerWidth + SEEN_MARGIN &&
      box.right > -SEEN_MARGIN
    );
  };
  watch(
    plot,
    (element) => {
      if (element && !seen.value && near(element)) seen.value = true;
    },
    { immediate: true, flush: 'post' },
  );
  useIntersectionObserver(
    () => (seen.value ? null : plot()),
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) seen.value = true;
    },
    () => ({ rootMargin: `${SEEN_MARGIN}px` }),
  );
  useEventListener(
    () => window,
    'beforeprint',
    () => (seen.value = true),
  );
  return () => seen.value;
}

/** 绘图区里画图形的矩形（SVG 坐标，px） */
export interface PlotRect {
  /** 左 */
  left: number;
  /** 上 */
  top: number;
  /** 宽 */
  width: number;
  /** 高 */
  height: number;
}

/** usePlotArea 的返回值 */
export interface PlotArea {
  /** 交给 ChartFrame 的 plotRef */
  ref: (element: HTMLElement | null) => void;
  /** 绘图区元素 */
  readonly element: HTMLElement | null;
  /** 宽（px） */
  readonly width: number;
  /** 高（px） */
  readonly height: number;
  /** 可以画了：量到了大小，也进入过视口 */
  readonly ready: boolean;
  /**
   * 图里文字（刻度、标注，主题的 fontSizes.xs）在绘图区上的实际字号（px）：主题改了字号、整体缩放时跟着变，
   * 留边距、避让按它算才和画出来的一致；量不到时是 12
   */
  readonly textSize: number;
  /** 估算文字宽度（px），按 textSize 乘上 scale（比 xs 小一点的标注写 11 / 12） */
  measure(text: string, scale?: number): number;
  /** 文字超过 maxWidth 时截短并加省略号，字号同 measure */
  truncate(text: string, maxWidth: number, scale?: number): string;
}

/** token 在元素上的长度换成 px；px、rem、em 之外或读不到时是 undefined */
function tokenPx(element: HTMLElement, token: string): number | undefined {
  const raw = tokenValue(element, token);
  const number = Number.parseFloat(raw);
  if (!Number.isFinite(number)) return undefined;
  if (raw.endsWith('rem'))
    return number * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  if (raw.endsWith('em')) return number * Number.parseFloat(getComputedStyle(element).fontSize);
  return raw.endsWith('px') ? number : undefined;
}

/** 绘图区的元素、大小与可见性（在 setup 里调用）；没有布局的环境（服务端、测试）里大小是 0，不画 */
export function usePlotArea(): PlotArea {
  const element = shallowRef<HTMLElement | null>(null);
  const size = shallowRef({ width: 0, height: 0 });
  const textSize = shallowRef(12);
  const seen = usePlotSeen(() => element.value);
  useResizeObserver(
    () => element.value,
    (entries) => {
      const box = entries.at(-1)!.contentRect;
      if (box.width !== size.value.width || box.height !== size.value.height)
        size.value = { width: box.width, height: box.height };
      // 字号跟着大小一起重读：换主题、整体缩放时版面会变，绘图区跟着变大小
      const px = element.value && tokenPx(element.value, String(t.fontSizes.xs));
      if (px && px !== textSize.value) textSize.value = px;
    },
  );
  return {
    ref: (value) => (element.value = value),
    get element() {
      return element.value;
    },
    get width() {
      return size.value.width;
    },
    get height() {
      return size.value.height;
    },
    get ready() {
      return seen() && size.value.width > 0 && size.value.height > 0;
    },
    get textSize() {
      return textSize.value;
    },
    measure: (text, scale = 1) => estimateTextWidth(text, textSize.value * scale),
    truncate: (text, maxWidth, scale = 1) => truncateText(text, maxWidth, textSize.value * scale),
  };
}

/** 事件在元素里的坐标（px） */
export function pointerIn(event: { clientX: number; clientY: number }, element: Element) {
  const box = element.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}

/** 事件落在的数据元素：最近的带 `data-<kind>`（值是序号）的祖先；几种都有时按 kinds 的先后 */
export interface ChartHit<K extends string> {
  /** 哪一种元素（`data-<kind>` 的 kind） */
  kind: K;
  /** 它的序号（`data-<kind>` 的值） */
  index: number;
}

/** 事件落在哪个数据元素上（图里的点、扇区、节点……各自标着 `data-<kind>="序号"`）；不在任何一个上是 null */
export function chartHit<K extends string>(event: Event, kinds: readonly K[]): ChartHit<K> | null {
  const target = (event.target as Element | null)?.closest?.(
    kinds.map((kind) => `[data-${kind}]`).join(','),
  );
  if (!target) return null;
  const kind = kinds.find((k) => target.hasAttribute(`data-${k}`))!;
  const index = Number(target.getAttribute(`data-${kind}`));
  return Number.isNaN(index) ? null : { kind, index };
}

/** 悬停：事件落在的数据元素，加上指针在 box（默认事件绑定的元素）里的坐标，给提示框定位 */
export function chartPointerHit<K extends string>(
  event: PointerEvent,
  kinds: readonly K[],
  box?: Element | null,
) {
  const hit = chartHit(event, kinds);
  return hit && { ...hit, ...pointerIn(event, box ?? (event.currentTarget as Element)) };
}

/** 进场：淡入；还有从 0 长出来的（柱、点），时长取主题的 lg */
const enter = `${t.durations.lg} ${t.easings.standard}`;

/**
 * 图表共用的配方（各种图表都认 components.Chart）：外层 root、上方一行 header、单位 unit / unitEnd、
 * 图例 legend 与图例项 legendItem、色块 swatch、绘图区 plot、空状态那一层 state、给读屏的数据表 table、
 * 提示框 tooltip 与其中的 tooltipContent、tooltipTitle、tooltipRow、tooltipLabel、tooltipValue。
 * 档位：clickable（绘图区能点）、off（图例里隐藏着的一项）、fading（提示框在淡出）。
 * SVG 里的网格、刻度这些画得多的图形不进配方（用 propsGrid、propsTick 这些部件属性定制）
 */
export const chartRecipe = css.recipe({
  name: 'Chart',
  parts: [
    'root',
    'header',
    'unit',
    'unitEnd',
    'actions',
    'legend',
    'legendItem',
    'swatch',
    'plot',
    'state',
    'table',
    'tooltip',
    'tooltipContent',
    'tooltipTitle',
    'tooltipRow',
    'tooltipLabel',
    'tooltipValue',
  ],
  base: {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: '_sm',
      // 在居中、弹性布局的容器里也占满一行：绘图区按容器宽度自适应
      width: '100%',
      minWidth: 0,
      fontSize: '_sm',
    },
    header: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '_md',
      minHeight: '1.5em',
    },
    unit: [textPresetStyles.meta],
    unitEnd: [textPresetStyles.meta],
    // 上方一行的操作（缩放按钮）：总在结束边，没有单位、图例时也不跑到起始边
    actions: { display: 'inline-flex', alignItems: 'center', marginInlineStart: 'auto' },
    legend: {
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'flex-end',
      gap: `${t.space.xs} ${t.space.md}`,
      marginInlineStart: 'auto',
    },
    // 图例项：ButtonBase 给出焦点环与按下的反馈，这里只定文字
    legendItem: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '_xs',
      color: { default: '_textMuted', _hover: '_text' },
      fontSize: '_xs',
      borderRadius: '_sm',
    },
    swatch: { width: '0.625em', height: '0.625em', borderRadius: '_sm', flexShrink: 0 },
    // contain: inline-size：画好的 SVG 写死了宽度，不能让它反过来撑住按内容定宽的外层（表格式的滚动区、
    // 起始对齐的弹性布局）；不然容器变窄时图表还是原来那么宽，量不到变化也就不重画
    plot: { position: 'relative', minWidth: 0, contain: 'inline-size' },
    state: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' },
    table: [visuallyHiddenStyles.hidden],
    tooltip: {
      position: 'absolute',
      top: 0,
      left: 0,
      zIndex: 1,
      boxSizing: 'border-box',
      paddingBlock: '_sm',
      paddingInline: '_md',
      borderWidth: '_xs',
      borderStyle: 'solid',
      borderColor: '_borderMuted',
      borderRadius: '_md',
      backgroundColor: '_surfaceRaised',
      color: '_text',
      boxShadow: '_md',
      whiteSpace: 'nowrap',
      pointerEvents: 'none',
      opacity: 1,
      transition: `opacity ${t.durations.sm} ${t.easings.standard}, transform ${t.durations.sm} ${t.easings.standard}`,
    },
    tooltipContent: { display: 'flex', flexDirection: 'column', gap: '_xs', fontSize: '_xs' },
    tooltipTitle: { fontWeight: '_medium' },
    tooltipRow: { display: 'flex', alignItems: 'center', gap: '_sm' },
    tooltipLabel: { color: '_textMuted', flexGrow: 1 },
    tooltipValue: {
      fontVariantNumeric: 'tabular-nums',
      fontWeight: '_medium',
      marginInlineStart: '_lg',
    },
  },
  variants: {
    // 点了能下钻：手形指针
    clickable: { true: { plot: { cursor: 'pointer' } }, false: {} },
    // 隐藏的系列：划线、色块变空心；不降低不透明度，文字仍要满足对比度
    off: { true: { legendItem: { textDecorationLine: 'line-through' } }, false: {} },
    fading: { true: { tooltip: { opacity: 0 } }, false: {} },
  },
});

/** 图表共用的部件（createUi / Provider 的 components.Chart.styles 按它定制，对各种图表都起作用） */
export type ChartPart = (typeof chartRecipe.parts)[number];

/** 图表共用部分（绘图区里的标记、XY 图）的部件标记（data-scope="chart"）；各图自己的部分用自己的配方 @internal */
export const chartPart = (part: string) => partAttrs(chartRecipe, part);

/**
 * 按项给的部件属性：固定的一份，或者按这一项（哪个系列、第几行……）返回一份：
 *   propsBar={({ series, index }) => index === best && { sx: styles.highlight }}
 */
export type ChartItemPart<Tag extends keyof JSX.IntrinsicElements, Item> =
  PartProps<Tag> | ((item: Item) => PartProps<Tag> | false | null | undefined);

/** 取出这一项的部件属性 @internal */
export function itemPart<Tag extends keyof JSX.IntrinsicElements, Item>(
  part: ChartItemPart<Tag, Item> | undefined,
  item: Item,
): PartProps<Tag> | undefined {
  return (typeof part === 'function' ? part(item) : part) || undefined;
}

/**
 * 图表里一个内部节点的属性：组件自己的样式与部件标记在底层，使用方的部件属性（propsXxx）盖在上面，
 * managed 是组件算出来的几何（坐标、尺寸、路径）——使用方能加 class、sx、事件、aria，挪不动图形。
 * 没有部件属性时不走合并：散点、地图一画上万个节点，和原来直接展开一样快。
 * part 是共用部分的名字（data-scope="chart"），或者各图用自己的部件标记（如 donutChartPart('segment')） @internal
 */
export function chartNode<Tag extends keyof JSX.IntrinsicElements>(
  part: string | PartAttrs,
  sx: SxStyles,
  user?: PartProps<Tag>,
  managed?: Record<string, unknown>,
): Record<string, unknown> {
  const marks = typeof part === 'string' ? chartPart(part) : part;
  // part 可以是配方给的部件层（带 sx）：以这里的 sx 为准（部件层的 sx 加上按项算的颜色、位置）
  if (!user) return elementProps({ ...marks, sx, ...managed });
  // 标签是泛型时 mergeAttrs 的层类型推不出来：这里只合并、不关心具体标签，按 never 交进去
  return mergeAttrs<Tag>({ ...marks, sx } as never, user as never, managed as never) as Record<
    string,
    unknown
  >;
}

/** 坐标轴的部件属性（直角坐标图表、时间轴图） */
export interface ChartAxisParts {
  /** 网格线的部件属性 */
  propsGrid?: PartProps<'line'>;
  /** 刻度文字的部件属性 */
  propsTick?: PartProps<'text'>;
  /** 坐标轴标题的部件属性 */
  propsAxisTitle?: PartProps<'text'>;
  /** 零线（数值轴有负数时）的部件属性 */
  propsBaseline?: PartProps<'line'>;
}

/** 提示框的部件属性 */
export interface ChartTooltipParts {
  /** 提示框（跟着指针的浮层）的部件属性 */
  propsTooltip?: PartProps<'div'>;
  /** 提示框内容（标题与各行的外层）的部件属性 */
  propsTooltipContent?: PartProps<'div'>;
  /** 提示框标题（类目、扇区名）的部件属性 */
  propsTooltipTitle?: PartProps<'div'>;
  /** 提示框里一行（色块、名字、数值）的部件属性 */
  propsTooltipRow?: PartProps<'div'>;
  /** 提示框里名字的部件属性 */
  propsTooltipLabel?: PartProps<'span'>;
  /** 提示框里数值的部件属性 */
  propsTooltipValue?: PartProps<'span'>;
}

/** 色块（图例、提示框里代表系列颜色的小方块）的部件属性：所有图表都有（图例） */
export interface ChartSwatchParts {
  /** 色块（图例、提示框里代表系列颜色的小方块）的部件属性 */
  propsSwatch?: PartProps<'span'>;
}

/** ChartFrame 交给绘图区里的提示框的部件属性 */
type ProvidedTooltipParts = ChartTooltipParts & ChartSwatchParts;

/** ChartFrame 把提示框的部件属性交给绘图区里的提示框（各图表不用一个个转交） */
const tooltipPartsKey: InjectionKey<() => ProvidedTooltipParts> = Symbol('chart-tooltip-parts');

/** ChartFrame 里调用：绘图区里的提示框从这里取部件属性 @internal */
export function provideChartTooltipParts(read: () => ProvidedTooltipParts) {
  provide(tooltipPartsKey, read);
}

/** 提示框的部件属性（没有 ChartFrame 在外层时是空的） @internal */
export function useChartTooltipParts(): () => ProvidedTooltipParts {
  return inject(tooltipPartsKey, () => ({}));
}

/**
 * 图表 SVG 的共用样式（组件之间共用，不进入口）：配方的基础样式与档位里都可以写成数组直接引用
 * （`label: [chartSvgStyles.labelMuted, chartSvgStyles.halo]`） @internal
 */
export const chartSvgStyles = css.create({
  // 坐标是物理方向（时间从左到右）：从右到左的页面里不镜像，不然 text-anchor 的 start / end 左右对调
  svg: {
    display: 'block',
    overflow: 'visible',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    direction: 'ltr',
  },
  grid: { stroke: '_borderMuted', strokeWidth: 1, shapeRendering: 'crispEdges' },
  // 零线（数值轴有负数时）
  baseline: { stroke: '_border', strokeWidth: 1, shapeRendering: 'crispEdges' },
  tick: { fill: '_textMuted', fontSize: '_xs' },
  axisTitle: { fill: '_textMuted', fontSize: '_xs' },
  // 十字线：指针所在类目的竖线
  crosshair: {
    stroke: '_borderStrong',
    strokeWidth: 1,
    strokeDasharray: '4 3',
    pointerEvents: 'none',
    shapeRendering: 'crispEdges',
  },
  // 柱状图悬停的类目：整格一层浅底
  hoverBand: { fill: '_fill', pointerEvents: 'none' },
  // 文字描一圈表面色的边：压在图形上也看得清
  halo: { paintOrder: 'stroke', stroke: '_surface', strokeWidth: 3, strokeLinejoin: 'round' },
  label: { fill: '_text', fontSize: '_xs' },
  labelMuted: { fill: '_textMuted', fontSize: '_xs' },
  labelStrong: { fill: '_text', fontSize: '_xs', fontWeight: '_medium' },
  noPointer: { pointerEvents: 'none' },
  fadeIn: {
    opacity: { default: 1, '@starting-style': 0 },
    transition: `opacity ${enter}`,
  },
  // 悬停别的图形时，其余的变淡
  dimmable: { transition: `opacity ${t.durations.sm} ${t.easings.standard}` },
  dimmed: { opacity: 0.25 },
  fill: (color: string) => ({ fill: color }),
  stroke: (color: string) => ({ stroke: color }),
});

/** 坐标轴上的一个刻度 */
export interface AxisTick {
  /** 位置：竖轴是纵坐标，横轴是横坐标（px） */
  position: number;
  /** 文字；空串时只画网格线 */
  label: string;
}

/** chartAxis 的参数 */
export interface ChartAxisOptions {
  /** 刻度文字在绘图区的哪一边 */
  side: 'left' | 'right' | 'bottom';
  /** 刻度 */
  ticks: readonly AxisTick[];
  /** 绘图区 */
  plot: PlotRect;
  /** 画网格线（穿过绘图区） */
  grid?: boolean;
  /** 刻度文字与绘图区的距离，默认 8 */
  gap?: number;
  /** 使用方给的网格线、刻度文字的部件属性 */
  parts?: ChartAxisParts;
}

/** 坐标轴：刻度文字，可带网格线（键是位置，更新时文字原地换） */
export function chartAxis({
  side,
  ticks,
  plot,
  grid = false,
  gap = 8,
  parts = {},
}: ChartAxisOptions): VNodeChild {
  const right = plot.left + plot.width;
  const bottom = plot.top + plot.height;
  return (
    <g>
      {grid &&
        ticks.map((tick) => {
          const p = Math.round(tick.position) + 0.5;
          const line =
            side === 'bottom'
              ? { x1: p, x2: p, y1: plot.top, y2: bottom }
              : { x1: plot.left, x2: right, y1: p, y2: p };
          return (
            <line
              key={`g${tick.position}`}
              {...chartNode<'line'>('grid', chartSvgStyles.grid, parts.propsGrid, line)}
            />
          );
        })}
      {ticks.map((tick) => {
        if (tick.label === '') return null;
        const place =
          side === 'bottom'
            ? {
                x: svgNumber(tick.position),
                y: bottom + gap,
                'text-anchor': 'middle',
                'dominant-baseline': 'hanging',
              }
            : {
                x: side === 'left' ? plot.left - gap : right + gap,
                y: svgNumber(tick.position),
                'text-anchor': side === 'left' ? 'end' : 'start',
                'dominant-baseline': 'central',
              };
        return (
          <text
            key={`t${tick.position}`}
            {...chartNode<'text'>('tick', chartSvgStyles.tick, parts.propsTick, place)}
          >
            {tick.label}
          </text>
        );
      })}
    </g>
  );
}

/** 一个提示框：指针在绘图区里的位置与内容 */
export interface ChartTip {
  /** 横坐标（px，相对绘图区） */
  x: number;
  /** 纵坐标 */
  y: number;
  /** 内容（chartTooltip 生成） */
  content: VNodeChild;
}

/**
 * 跟着指针的提示框：放在指针右侧，过了绘图区的一半放到左侧；纵向以指针为中线。
 * 消失时保留上一次的内容淡出。给读屏的是数据表，提示框和绘图区一样对读屏隐藏
 */
export const ChartTooltipBox = _component(
  ({ tip, width }: { tip: ChartTip | null; width: number }) => {
    const parts = useChartTooltipParts();
    const ui = useComponent(chartRecipe, () => ({}));
    let last: ChartTip | null = null;
    return () => {
      if (tip) last = tip;
      const shown = tip ?? last;
      if (!shown) return null;
      const flip = shown.x > width / 2;
      const left = flip ? shown.x - 14 : shown.x + 14;
      // 位置是组件算的（受管）；使用方的 style 排在前面，可以加别的属性但盖不掉 transform
      const transform = `translate(${Math.round(left)}px, ${Math.round(shown.y)}px) translate(${flip ? '-100%' : '0'}, -50%)`;
      return (
        <div
          {...mergeAttrs<'div'>(ui({ fading: !tip }).parts.tooltip, parts().propsTooltip, {
            style: { transform },
          })}
        >
          {shown.content}
        </div>
      );
    };
  },
);
