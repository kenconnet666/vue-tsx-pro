/**
 * 网络图：节点与连线，看谁和谁有关系、关系有多强（案例与触发事件的匹配、团队与供应商的协作、依赖关系）。
 *
 *   <GraphChart aria-label="协作关系" nodes={nodes} links={links} layout="layered" groups={teams} />
 *
 * 节点是 { id, label?, sublabel?, group?, color?, shape?, size? }，连线是 { source, target, value?, label?, dashed? }。
 * 布局（见 graphLayout）：force（默认，力导向）、layered（分层，direction 定方向）、circular、concentric、parallel
 * （按 group 分列），在画之前同步算好，结果每次相同。
 * 写了 groups 时同组的节点框在一起（layered、parallel 布局；力导向、环形布局里组只决定颜色，框会互相盖住）；
 * 节点的颜色默认按组取色板，没有组时都是 chart1。
 * 连线写了 value 时按大小加粗（1–6px），悬停看“起点 → 终点”与数值。点节点选中它（selected 双向绑定），
 * 与它不相连的节点、连线变淡；点空白处取消。能拖动画布、按住 Ctrl 滚轮缩放（zoom={false} 关掉；直接滚轮照常滚动页面），
 * 双击放大一档、已放大时回到全图。给读屏的数据表每条连线一行；单位、加载与空状态同其他图表（见 ChartFrame）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { layerStyles } from '../utils/style/styles';
import { shallowRef, type VNodeChild } from 'vue';
import { useLang } from '../config/context';
import { useFormat, type NumericFormat } from '../config/lang/format';
import { colors, t } from '../config/theme/tokens';
import { Skeleton } from '../feedback/Skeleton';
import { svgNumber } from '../utils/data/number';
import { toNumber, type NumericValue } from '../utils/data/numeric';
import { usePanZoom } from '../utils/dom/pan-zoom';
import type { IconButtonProps } from '../base/IconButton';
import { ZoomControls } from '../navigation/ZoomControls';
import { elementProps, type PartProps } from '../utils/props';
import { ChartFrame, chartTooltip, useChartValueText, type ChartFrameParts } from './frame';
import {
  ChartTooltipBox,
  chartSvgStyles,
  chartHit,
  chartNode,
  chartPointerHit,
  itemPart,
  usePlotArea,
  type ChartItemPart,
  type ChartTip,
  type ChartTooltipParts,
} from './plot';
import { resolveColor, type ChartColor } from './series';
import { useComponent } from '../config/components';

/** 节点的形状 */
export interface GraphChartShapes {
  /** 圆（默认） */
  circle: unknown;
  /** 方块 */
  square: unknown;
  /** 六边形 */
  hexagon: unknown;
  /** 三角 */
  triangle: unknown;
}

/** 布局 */
export interface GraphChartLayouts {
  /** 力导向（默认）：相连的靠近、不相连的推开，适合看关系疏密 */
  force: unknown;
  /** 分层：沿 direction 一层层排开，适合有先后、上下游的关系 */
  layered: unknown;
  /** 排成一圈 */
  circular: unknown;
  /** 同心圆：连得多的在中间 */
  concentric: unknown;
  /** 按 group 分列，组内按连接排 */
  parallel: unknown;
}

/** 一个节点 */
export interface GraphChartNode {
  /** id：连线里用它指节点 */
  id: string;
  /** 名称，写在节点下面；不写时用 id */
  label?: string;
  /** 名称下面的小字 */
  sublabel?: string;
  /** 所在的组（groups 里的 id）：同组的框在一起、颜色相同 */
  group?: string;
  /** 颜色；不写时按组取色板，没有组时是 chart1 */
  color?: ChartColor;
  /** 形状，默认 circle */
  shape?: keyof GraphChartShapes;
  /** 大小（px），默认 28 */
  size?: number;
}

/** 一条连线 */
export interface GraphChartLink {
  /** 起点节点的 id */
  source: string;
  /** 终点节点的 id */
  target: string;
  /** 强度：写了时按大小加粗；提示框、数据表里显示 */
  value?: NumericValue;
  /** 线上的短标签（几个字以内） */
  label?: string;
  /** 虚线：弱关系、待定的关系 */
  dashed?: boolean;
  /** 颜色；默认是边框色 */
  color?: ChartColor;
}

/** 一组节点 */
export interface GraphChartGroup {
  /** 组的 id：节点的 group 指它 */
  id: string;
  /** 组名：写在框上 */
  label: string;
  /** 颜色；不写时按组的顺序取色板 */
  color?: ChartColor;
}

/** 网络图自己的部件属性：盖在组件的样式上，几何（位置、路径、粗细）由组件算；平移缩放的外层留在内部 */
export interface GraphChartParts {
  /** 绘图的 svg */
  propsSvg?: PartProps<'svg'>;
  /** 底色（也是点空白处取消选中的地方） */
  propsBackground?: PartProps<'rect'>;
  /** 分组的框；可以按组给 */
  propsPanelBox?: ChartItemPart<'rect', GraphChartGroup>;
  /** 分组框上的组名 */
  propsPanelLabel?: ChartItemPart<'text', GraphChartGroup>;
  /** 连线；可以按连线给 */
  propsLink?: ChartItemPart<'path', GraphChartLink>;
  /** 连线末端的箭头 */
  propsLinkArrow?: ChartItemPart<'path', GraphChartLink>;
  /** 连线标签的底 */
  propsLinkLabelBox?: ChartItemPart<'rect', GraphChartLink>;
  /** 连线的标签 */
  propsLinkLabel?: ChartItemPart<'text', GraphChartLink>;
  /** 节点的形状；可以按节点给 */
  propsNodeShape?: ChartItemPart<'path', GraphChartNode>;
  /** 节点下面的名称 */
  propsNodeLabel?: ChartItemPart<'text', GraphChartNode>;
  /** 名称下面的小字 */
  propsNodeSublabel?: ChartItemPart<'text', GraphChartNode>;
}

/** GraphChart 的选项：可以在 createUi / Provider 的 components.GraphChart.defaults 里统一设置 */
export interface GraphChartOptions {
  /**
   * 节点的默认大小（px），节点自己写了 size 的以它为准
   * @default 28
   */
  nodeSize?: number;
}

/** 未声明的属性落到外层 div（role="figure"）上，aria-label 是图表的名称 */
export interface GraphChartProps
  extends
    PartProps<'div', 'role' | 'aria-busy'>,
    ChartFrameParts,
    GraphChartOptions,
    ChartTooltipParts,
    GraphChartParts {
  /** 节点 */
  nodes: readonly GraphChartNode[];
  /** 连线 */
  links: readonly GraphChartLink[];
  /** 分组：同组的节点框在一起（layered、parallel 布局），颜色相同 */
  groups?: readonly GraphChartGroup[];
  /**
   * 布局
   * @default 'force'
   */
  layout?: keyof GraphChartLayouts;
  /**
   * 分层、分列布局的方向：LR 从左到右，TB 从上到下
   * @default 'LR'
   */
  direction?: 'LR' | 'TB';
  /** 连线带箭头；默认分层布局带，其余不带 */
  arrows?: boolean;
  /** 连线数值的格式：提示框、数据表共用 */
  valueFormat?: NumericFormat;
  /** 连线数值的单位：显示在左上方，数值后面带上 */
  unit?: string;
  /**
   * 绘图区的高度；数字按 px
   * @default 360
   */
  height?: number | string;
  /**
   * 能拖动画布、按住 Ctrl 滚轮缩放；标题行的结束边有缩放按钮（放大、缩小、复位，键盘与读屏也能缩放）
   * @default true
   */
  zoom?: boolean;
  /** 缩放按钮（放大、缩小、复位）的部件属性 */
  propsControl?: Partial<IconButtonProps>;
  /**
   * 悬停时的提示框
   * @default true
   */
  tooltip?: boolean;
  /** 选中的节点 id：点节点时写回，父级写 _selected={x}；点空白处变回 null */
  _selected?: string | null;
  /**
   * 加载中：绘图区显示骨架，带 aria-busy
   * @default false
   */
  loading?: boolean;
  /** 没有数据时显示的内容，默认是“暂无数据” */
  empty?: VNodeChild;
  /**
   * 点了一个节点（下钻）：参数是这个节点与它的位置；写了它时节点的指针是手形。
   * 点图是鼠标的捷径：同样的去处在页面上还要有链接或按钮
   */
  onItemClick?: (node: GraphChartNode, index: number) => void;
}

/** 悬停别的节点时淡下去的过渡 */
const fade = { transition: `opacity ${t.durations.sm} ${t.easings.standard}` } as const;

/**
 * 网络图的配方：部件 viewport（平移缩放的一层）、svg、background、content（进场淡入的一层）、
 * panel / panelBox / panelLabel（分组框）、linkGroup / link / linkArrow / linkLabelBox / linkLabel（连线）、
 * node / nodeShape / nodeLabel / nodeSublabel（节点）、wheelHint（滚轮缩放的提示）、skeleton。
 * 档位：pannable（能拖动平移）、clickable（节点能点）、dashed（虚线的连线）、selected（选中的节点）。
 * 外层、提示框这些共用的部分见 chartRecipe（components.Chart）
 */
export const graphChartRecipe = css.recipe({
  name: 'GraphChart',
  parts: [
    'viewport',
    'svg',
    'background',
    'content',
    'panel',
    'panelBox',
    'panelLabel',
    'linkGroup',
    'link',
    'linkArrow',
    'linkLabelBox',
    'linkLabel',
    'node',
    'nodeShape',
    'nodeLabel',
    'nodeSublabel',
    'wheelHint',
    'skeleton',
  ],
  base: {
    viewport: [layerStyles.fill],
    svg: [chartSvgStyles.svg],
    background: { fill: 'transparent' },
    content: [chartSvgStyles.fadeIn],
    panel: {},
    panelBox: { fill: '_surfaceMuted', strokeWidth: 1 },
    panelLabel: { fill: '_textMuted', fontSize: '_xs', fontWeight: '_medium' },
    linkGroup: fade,
    link: { fill: 'none', ...fade },
    linkArrow: {},
    linkLabelBox: { fill: '_fill' },
    linkLabel: { fill: '_text', fontSize: '_xs' },
    node: fade,
    nodeShape: { stroke: '_surface', strokeWidth: 2 },
    nodeLabel: [chartSvgStyles.halo, { fill: '_text', fontSize: '_xs', fontWeight: '_medium' }],
    nodeSublabel: [chartSvgStyles.halo, { fill: '_textMuted', fontSize: '_xs' }],
    wheelHint: {
      position: 'absolute',
      top: '_sm',
      insetInlineEnd: '_sm',
      paddingBlock: '_xs',
      paddingInline: '_sm',
      borderRadius: '_md',
      backgroundColor: '_surfaceRaised',
      boxShadow: '_sm',
      color: '_textMuted',
      fontSize: '_xs',
      pointerEvents: 'none',
    },
    // 形状是 Skeleton 的 fill
    skeleton: {},
  },
  variants: {
    // 能缩放时拖动平移：光标是小手
    pannable: {
      true: { viewport: { cursor: { default: 'grab', _active: 'grabbing' } } },
      false: {},
    },
    clickable: { true: { node: { cursor: 'pointer' } }, false: {} },
    dashed: { true: { link: { strokeDasharray: '5 4' } }, false: {} },
    // 选中的节点：外面一圈强调色
    selected: { true: { nodeShape: { stroke: '_accent', strokeWidth: 3 } }, false: {} },
  },
});

/** 网络图的部件（createUi / Provider 的 components.GraphChart.styles 按它定制） */
export type GraphChartPart = (typeof graphChartRecipe.parts)[number];

/** 名字的行高、名字最多几个字宽（px） */
const LINE = 16;
const LABEL_MAX = 120;
/** 分组框四周、顶上（写组名）留的空 */
const PANEL_PAD = 16;
const PANEL_TITLE = 22;
/** 箭头的长与宽 */
const ARROW = 8;

/** 节点的形状：中心在原点、外接圆直径 size 的 SVG 路径 */
function shapePath(shape: keyof GraphChartShapes, size: number): string {
  const r = size / 2;
  const polygon = (count: number, rotate: number, radius: number) =>
    `${Array.from({ length: count }, (_, i) => {
      const angle = rotate + (i / count) * Math.PI * 2;
      return `${i ? 'L' : 'M'}${svgNumber(radius * Math.cos(angle))},${svgNumber(radius * Math.sin(angle))}`;
    }).join('')}Z`;
  if (shape === 'square') {
    const half = r * 0.86;
    return `M${-half},${-half}H${half}V${half}H${-half}Z`;
  }
  if (shape === 'hexagon') return polygon(6, 0, r);
  if (shape === 'triangle') return polygon(3, -Math.PI / 2, r * 1.1);
  return `M${-r},0A${r},${r},0,1,1,${r},0A${r},${r},0,1,1,${-r},0Z`;
}

/** 画图用的节点：带上名称、颜色与位置 */
interface PlacedNode extends GraphChartNode {
  label: string;
  fill: string;
  index: number;
  size: number;
  x: number;
  y: number;
}

/** 悬停的节点或连线 */
interface GraphHover {
  kind: 'node' | 'link';
  index: number;
  x: number;
  y: number;
}

/*
 * 网络图的布局：给每个节点算出坐标（单位是 px，原点任意，画的时候再整体居中、按绘图区缩放）。
 *
 * - force：力导向（d3-force 的做法：连线像弹簧、节点互相排斥、往中心拉、不重叠），从固定的初始位置迭代 300 步，结果是确定的；
 * - layered：分层（Sugiyama 的简化版：去环、按最长路径分层、重心法几轮减少交叉、向邻居的平均位置靠拢），direction 定方向；
 * - circular：排成一圈；concentric：连得多的在中间，一圈圈往外；parallel：按组分列，列里按连接排。
 * 有组时 layered、circular、parallel 让同组的节点挨在一起（组的先后按 groups）。
 *
 *   const positions = graphLayout(nodes, links, { layout: 'layered', direction: 'LR', groups: ['a', 'b'] });
 *   positions.get('n1')   // { x, y }
 */

/** 布局 */
export type GraphLayoutName = 'force' | 'layered' | 'circular' | 'concentric' | 'parallel';

/** 布局的输入：一个节点与它占的地方（节点加名字的外框） */
export interface GraphLayoutInput {
  /** id */
  id: string;
  /** 所在的组 */
  group?: string;
  /** 占的宽 */
  width: number;
  /** 占的高 */
  height: number;
}

/** graphLayout 的选项 */
export interface GraphLayoutOptions {
  /** 布局 */
  layout: GraphLayoutName;
  /** 分层、分列的方向：LR 从左到右，TB 从上到下 */
  direction?: 'LR' | 'TB';
  /** 组的先后 */
  groups?: readonly string[];
  /** 力导向的连线长度，默认 90 */
  linkDistance?: number;
  /** 力导向的排斥强度（负数），默认 -600 */
  charge?: number;
}

/** 一个点 */
interface Position {
  x: number;
  y: number;
}

type Links = readonly { source: string; target: string }[];

/** 节点的邻居：按 id 查 */
function neighbors(nodes: readonly GraphLayoutInput[], links: Links): Map<string, string[]> {
  const map = new Map(nodes.map((node) => [node.id, [] as string[]]));
  for (const link of links) {
    if (link.source === link.target) continue;
    map.get(link.source)?.push(link.target);
    map.get(link.target)?.push(link.source);
  }
  return map;
}

/** 按组排先后：组在 groups 里的位置，没有组的排最后；同组按原来的顺序 */
function groupRank(groups: readonly string[] | undefined) {
  return (node: GraphLayoutInput) => {
    const index = node.group === undefined ? -1 : (groups ?? []).indexOf(node.group);
    return index < 0 ? (groups?.length ?? 0) : index;
  };
}

/** 力导向（见文件开头） */
function force(
  nodes: readonly GraphLayoutInput[],
  links: Links,
  distance: number,
  charge: number,
): Map<string, Position> {
  const index = new Map(nodes.map((node, i) => [node.id, i]));
  // 初始位置：向日葵式的螺旋（同 d3-force），节点均匀铺开，结果每次相同
  const points = nodes.map((_, i) => {
    const radius = 10 * Math.sqrt(0.5 + i);
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle), vx: 0, vy: 0 };
  });
  const edges = links.flatMap((link) => {
    const s = index.get(link.source);
    const t = index.get(link.target);
    return s === undefined || t === undefined || s === t ? [] : [[s, t] as const];
  });
  const count = points.map(() => 0);
  for (const [s, t] of edges) {
    count[s]! += 1;
    count[t]! += 1;
  }
  const radii = nodes.map((node) => Math.hypot(node.width, node.height) / 2);
  // 两点重合时给一点确定的偏移，免得除以 0
  const jiggle = (i: number) => (i + 1) * 1e-6;
  const decay = 1 - 0.001 ** (1 / 300);
  let alpha = 1;
  for (let tick = 0; tick < 300; tick += 1) {
    alpha += (0 - alpha) * decay;
    for (const [s, t] of edges) {
      const a = points[s]!;
      const b = points[t]!;
      let dx = b.x + b.vx - a.x - a.vx || jiggle(s);
      let dy = b.y + b.vy - a.y - a.vy || jiggle(t);
      const length = Math.hypot(dx, dy);
      const strength = 1 / Math.min(count[s]!, count[t]!);
      const k = ((length - distance) / length) * alpha * strength;
      const bias = count[s]! / (count[s]! + count[t]!);
      dx *= k;
      dy *= k;
      b.vx -= dx * bias;
      b.vy -= dy * bias;
      a.vx += dx * (1 - bias);
      a.vy += dy * (1 - bias);
    }
    for (let i = 0; i < points.length; i += 1)
      for (let j = 0; j < points.length; j += 1) {
        if (i === j) continue;
        const dx = points[j]!.x - points[i]!.x || jiggle(i);
        const dy = points[j]!.y - points[i]!.y || jiggle(j);
        const squared = Math.max(dx * dx + dy * dy, 1);
        const w = (charge * alpha) / squared;
        points[i]!.vx += dx * w;
        points[i]!.vy += dy * w;
      }
    for (const point of points) {
      point.vx *= 0.6;
      point.vy *= 0.6;
      point.x += point.vx;
      point.y += point.vy;
    }
    // 不重叠：两两推开到外框的半径之和
    for (let i = 0; i < points.length; i += 1)
      for (let j = i + 1; j < points.length; j += 1) {
        const a = points[i]!;
        const b = points[j]!;
        const dx = b.x - a.x || jiggle(i);
        const dy = b.y - a.y || jiggle(j);
        const length = Math.hypot(dx, dy);
        const room = (radii[i]! + radii[j]!) * 0.6;
        if (length >= room) continue;
        const push = ((room - length) / length) * 0.5;
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
      }
  }
  return new Map(nodes.map((node, i) => [node.id, { x: points[i]!.x, y: points[i]!.y }]));
}

/**
 * 分层：每层里节点按 order 的顺序排，层与层之间 rankGap、层内按各自的外框留空；
 * 几轮向邻居的平均位置靠拢（保持顺序、不重叠），连线更直
 */
function placeLayers(
  layers: readonly GraphLayoutInput[][],
  around: Map<string, string[]>,
  vertical: boolean,
  rankGap: number,
): Map<string, Position> {
  const breadth = (node: GraphLayoutInput) => (vertical ? node.width : node.height) + 16;
  const along = new Map<string, number>();
  // 每层先居中排开
  for (const layer of layers) {
    const total = layer.reduce((sum, node) => sum + breadth(node), 0);
    let position = -total / 2;
    for (const node of layer) {
      along.set(node.id, position + breadth(node) / 2);
      position += breadth(node);
    }
  }
  /** 一层节点挪到邻居的平均位置，再从中间往两头推开、不重叠 */
  const relax = (layer: readonly GraphLayoutInput[]) => {
    const wanted = layer.map((node) => {
      const others = (around.get(node.id) ?? []).filter((id) => along.has(id));
      return others.length
        ? others.reduce((sum, id) => sum + along.get(id)!, 0) / others.length
        : along.get(node.id)!;
    });
    layer.forEach((node, i) => along.set(node.id, wanted[i]!));
    const middle = layer.length >> 1;
    for (let i = middle + 1; i < layer.length; i += 1) {
      const min = along.get(layer[i - 1]!.id)! + (breadth(layer[i - 1]!) + breadth(layer[i]!)) / 2;
      along.set(layer[i]!.id, Math.max(along.get(layer[i]!.id)!, min));
    }
    for (let i = middle - 1; i >= 0; i -= 1) {
      const max = along.get(layer[i + 1]!.id)! - (breadth(layer[i + 1]!) + breadth(layer[i]!)) / 2;
      along.set(layer[i]!.id, Math.min(along.get(layer[i]!.id)!, max));
    }
  };
  for (let round = 0; round < 4; round += 1) {
    for (const layer of layers.slice(1)) relax(layer);
    for (const layer of layers.slice(0, -1).reverse()) relax(layer);
  }
  const positions = new Map<string, Position>();
  layers.forEach((layer, rank) => {
    for (const node of layer) {
      const across = rank * rankGap;
      const value = along.get(node.id)!;
      positions.set(node.id, vertical ? { x: value, y: across } : { x: across, y: value });
    }
  });
  return positions;
}

/** 重心法排每层的顺序：几轮上下来回，按相邻层里邻居的平均位置排；有组时组优先 */
function orderLayers(
  layers: GraphLayoutInput[][],
  around: Map<string, string[]>,
  rankOf: (node: GraphLayoutInput) => number,
) {
  const position = new Map<string, number>();
  const record = () =>
    layers.forEach((layer) => layer.forEach((node, i) => position.set(node.id, i)));
  record();
  const sweep = (layer: GraphLayoutInput[], neighborLayer: GraphLayoutInput[]) => {
    const inNeighbor = new Set(neighborLayer.map((node) => node.id));
    const center = (node: GraphLayoutInput) => {
      const others = (around.get(node.id) ?? []).filter((id) => inNeighbor.has(id));
      return others.length
        ? others.reduce((sum, id) => sum + position.get(id)!, 0) / others.length
        : position.get(node.id)!;
    };
    const keys = new Map(layer.map((node) => [node.id, center(node)]));
    layer.sort((a, b) => rankOf(a) - rankOf(b) || keys.get(a.id)! - keys.get(b.id)!);
    layer.forEach((node, i) => position.set(node.id, i));
  };
  for (let round = 0; round < 6; round += 1) {
    for (let i = 1; i < layers.length; i += 1) sweep(layers[i]!, layers[i - 1]!);
    for (let i = layers.length - 2; i >= 0; i -= 1) sweep(layers[i]!, layers[i + 1]!);
  }
}

/** 分层：去环后按最长路径分层（见文件开头） */
function layered(
  nodes: readonly GraphLayoutInput[],
  links: Links,
  vertical: boolean,
  groups: readonly string[] | undefined,
): Map<string, Position> {
  const ids = new Set(nodes.map((node) => node.id));
  const outgoing = new Map(nodes.map((node) => [node.id, [] as string[]]));
  // 去环：深度优先，指回栈里节点的边不算（等于把它反过来）
  const state = new Map<string, 'open' | 'done'>();
  const visit = (id: string) => {
    state.set(id, 'open');
    for (const link of links) {
      if (link.source !== id || !ids.has(link.target) || link.target === id) continue;
      const seen = state.get(link.target);
      if (seen === 'open') continue;
      outgoing.get(id)!.push(link.target);
      if (!seen) visit(link.target);
    }
    state.set(id, 'done');
  };
  for (const node of nodes) if (!state.has(node.id)) visit(node.id);
  // 最长路径：按拓扑序，节点的层 = 前驱的层 + 1 的最大值
  const indegree = new Map(nodes.map((node) => [node.id, 0]));
  for (const targets of outgoing.values())
    for (const target of new Set(targets)) indegree.set(target, indegree.get(target)! + 1);
  const rank = new Map(nodes.map((node) => [node.id, 0]));
  const queue = nodes.filter((node) => indegree.get(node.id) === 0).map((node) => node.id);
  while (queue.length) {
    const id = queue.shift()!;
    for (const target of new Set(outgoing.get(id))) {
      rank.set(target, Math.max(rank.get(target)!, rank.get(id)! + 1));
      indegree.set(target, indegree.get(target)! - 1);
      if (indegree.get(target) === 0) queue.push(target);
    }
  }
  const byRank = groupRank(groups);
  const layers: GraphLayoutInput[][] = [];
  for (const node of [...nodes].sort((a, b) => byRank(a) - byRank(b)))
    (layers[rank.get(node.id)!] ??= []).push(node);
  const filled = layers.filter(Boolean);
  const around = neighbors(nodes, links);
  orderLayers(filled, around, byRank);
  // 层间距：横向时要放得下名字（外框的宽），纵向时放得下节点加名字的高
  const extent = Math.max(...nodes.map((node) => (vertical ? node.height : node.width)));
  return placeLayers(filled, around, vertical, extent + (groups?.length ? 72 : 48));
}

/** 环形：按组、按原来的顺序排成一圈，圈的大小放得下所有外框 */
function circular(nodes: readonly GraphLayoutInput[], groups: readonly string[] | undefined) {
  const byRank = groupRank(groups);
  const sorted = [...nodes].sort((a, b) => byRank(a) - byRank(b));
  const perimeter = sorted.reduce((sum, node) => sum + Math.max(node.width, node.height) + 12, 0);
  const radius = Math.max(perimeter / (Math.PI * 2), 60);
  return new Map(
    sorted.map((node, i) => {
      const angle = (i / sorted.length) * Math.PI * 2 - Math.PI / 2;
      return [node.id, { x: radius * Math.cos(angle), y: radius * Math.sin(angle) }];
    }),
  );
}

/** 同心圆：连接数最多的在圆心，往外每圈放得下多少放多少 */
function concentric(nodes: readonly GraphLayoutInput[], links: Links) {
  const around = neighbors(nodes, links);
  const sorted = [...nodes].sort(
    (a, b) => (around.get(b.id)?.length ?? 0) - (around.get(a.id)?.length ?? 0),
  );
  const footprint = Math.max(...nodes.map((node) => Math.max(node.width, node.height))) + 12;
  const positions = new Map<string, Position>();
  let ring = 0;
  let placed = 0;
  while (placed < sorted.length) {
    const radius = ring * footprint;
    const capacity = ring === 0 ? 1 : Math.max(1, Math.floor((Math.PI * 2 * radius) / footprint));
    const members = sorted.slice(placed, placed + capacity);
    members.forEach((node, i) => {
      const angle = (i / members.length) * Math.PI * 2 - Math.PI / 2;
      positions.set(node.id, { x: radius * Math.cos(angle), y: radius * Math.sin(angle) });
    });
    placed += members.length;
    ring += 1;
  }
  return positions;
}

/** 分列：每组一列（没有组的单独一列），列里按重心法排 */
function parallel(
  nodes: readonly GraphLayoutInput[],
  links: Links,
  vertical: boolean,
  groups: readonly string[] | undefined,
) {
  const byRank = groupRank(groups);
  const columns: GraphLayoutInput[][] = [];
  for (const node of nodes) (columns[byRank(node)] ??= []).push(node);
  const filled = columns.filter(Boolean);
  const around = neighbors(nodes, links);
  orderLayers(filled, around, () => 0);
  const extent = Math.max(...nodes.map((node) => (vertical ? node.height : node.width)));
  return placeLayers(filled, around, vertical, extent + 96);
}

/** 网络图的布局（见文件开头） */
export function graphLayout(
  nodes: readonly GraphLayoutInput[],
  links: Links,
  { layout, direction = 'LR', groups, linkDistance = 90, charge = -600 }: GraphLayoutOptions,
): Map<string, Position> {
  if (nodes.length === 0) return new Map();
  const vertical = direction === 'TB';
  if (layout === 'layered') return layered(nodes, links, vertical, groups);
  if (layout === 'circular') return circular(nodes, groups);
  if (layout === 'concentric') return concentric(nodes, links);
  if (layout === 'parallel') return parallel(nodes, links, vertical, groups);
  return force(nodes, links, linkDistance, charge);
}

/** 网络图 */
export const GraphChart = _component(
  ({
    nodes,
    links,
    groups,
    layout = 'force',
    direction = 'LR',
    arrows,
    valueFormat,
    unit,
    height = 360,
    zoom = true,
    propsControl,
    tooltip = true,
    _selected: selected = _bindable<string | null>(null),
    loading = false,
    empty,
    onItemClick,
    propsSvg,
    propsBackground,
    propsPanelBox,
    propsPanelLabel,
    propsLink,
    propsLinkArrow,
    propsLinkLabelBox,
    propsLinkLabel,
    propsNodeShape,
    propsNodeLabel,
    propsNodeSublabel,
    nodeSize,
    ...rest
  }: GraphChartProps) => {
    const lang = useLang();
    const format = useFormat();
    const ui = useComponent(graphChartRecipe, () => ({ nodeSize }), { nodeSize: 28 });
    /** 这一次渲染的部件层：能不能平移、点节点对整张图一样 */
    const parts = (state: { dashed?: boolean; selected?: boolean } = {}) =>
      ui({ pannable: !!zoom, clickable: onItemClick != null, ...state }).parts;
    const valueText = useChartValueText(() => ({ valueFormat, unit }));
    const area = usePlotArea();
    const viewport = shallowRef<HTMLElement | null>(null);
    let hovered = _state.raw<GraphHover | null>(null);
    let wheelHint = _state(false);
    let hintTimer: ReturnType<typeof setTimeout> | undefined;
    _effect(() => () => clearTimeout(hintTimer));

    // 滚轮默认滚动页面，按住 Ctrl（或 ⌘、触控板捏合）才缩放；按在节点上的拖动不平移（点选节点）
    const view = usePanZoom({
      viewport: () => viewport.value,
      min: 0.3,
      max: 4,
      disabled: () => !zoom,
      filter: (event) => {
        if (event instanceof WheelEvent && !event.ctrlKey && !event.metaKey) {
          wheelHint = true;
          clearTimeout(hintTimer);
          hintTimer = setTimeout(() => (wheelHint = false), 1500);
          return false;
        }
        return !(event.type === 'dblclick' && (event.target as Element).closest?.('[data-node]'));
      },
    });

    const groupColors = _derived(
      new Map(
        (groups ?? []).map((group, position) => [group.id, resolveColor(group.color, position)]),
      ),
    );
    const byId = _derived(new Map(nodes.map((node) => [node.id, node])));
    const labelOf = (id: string) => byId.get(id)?.label ?? id;
    // 只留两端都在的连线；最大值用来把粗细缩放到 1–6px
    const shownLinks = _derived(
      links.filter((link) => byId.has(link.source) && byId.has(link.target)),
    );
    const amounts = _derived(
      shownLinks.map((link) => (link.value === undefined ? undefined : toNumber(link.value))),
    );
    const maxAmount = _derived(Math.max(0, ...amounts.map((amount) => amount ?? 0)));
    const degree = _derived.by(() => {
      const counts = new Map<string, number>();
      for (const link of shownLinks) {
        counts.set(link.source, (counts.get(link.source) ?? 0) + 1);
        counts.set(link.target, (counts.get(link.target) ?? 0) + 1);
      }
      return counts;
    });
    const layered = () => layout === 'layered';
    // 分组框只在按层、按列排的布局里画：其余布局不按组排，框会互相盖住
    const framed = () => layered() || layout === 'parallel';

    /** 布局：节点的位置（未缩放，单位 px） */
    const positions = _derived.by(() => {
      const inputs = nodes.map((node) => {
        const size = node.size ?? ui().options.nodeSize;
        const label = node.label ?? node.id;
        const textWidth = Math.min(
          LABEL_MAX,
          Math.max(area.measure(label), area.measure(node.sublabel ?? '')),
        );
        return {
          id: node.id,
          group: node.group,
          width: Math.max(size, textWidth) + 8,
          height: size + 6 + LINE * (node.sublabel ? 2 : 1),
        };
      });
      return graphLayout(inputs, shownLinks, {
        layout,
        direction,
        groups: groups?.map((group) => group.id),
      });
    });

    /** 放进绘图区：位置按绘图区缩放、居中（节点与文字不缩放），最多放大到 1.2 倍 */
    const placed = _derived.by((): PlacedNode[] => {
      const items = nodes.map((node, index) => {
        const position = positions.get(node.id) ?? { x: 0, y: 0 };
        return {
          ...node,
          label: node.label ?? node.id,
          fill: node.color
            ? resolveColor(node.color, 0)
            : ((node.group && groupColors.get(node.group)) ?? resolveColor('chart1', 0)),
          index,
          size: node.size ?? ui().options.nodeSize,
          x: position.x,
          y: position.y,
        };
      });
      if (!items.length) return items;
      const xs = items.map((item) => item.x);
      const ys = items.map((item) => item.y);
      const [minX, maxX, minY, maxY] = [
        Math.min(...xs),
        Math.max(...xs),
        Math.min(...ys),
        Math.max(...ys),
      ];
      const frame = framed() && groups?.length ? PANEL_PAD : 0;
      // 四周留出节点、名字与分组框
      const room = {
        x: LABEL_MAX / 2 + frame + 8,
        top: ui().options.nodeSize / 2 + frame + (frame ? PANEL_TITLE : 0) + 8,
        bottom: ui().options.nodeSize / 2 + LINE * 2 + frame + 8,
      };
      const width = area.width - room.x * 2;
      const height = area.height - room.top - room.bottom;
      const scale = Math.min(
        1.2,
        maxX > minX ? width / (maxX - minX) : 1.2,
        maxY > minY ? height / (maxY - minY) : 1.2,
      );
      const offsetX = room.x + (width - (maxX - minX) * scale) / 2 - minX * scale;
      const offsetY = room.top + (height - (maxY - minY) * scale) / 2 - minY * scale;
      return items.map((item) => ({
        ...item,
        x: item.x * scale + offsetX,
        y: item.y * scale + offsetY,
      }));
    });
    const placedById = _derived(new Map(placed.map((node) => [node.id, node])));

    /** 选中节点时它与相连的节点、连线保持原样，其余变淡 */
    const connected = _derived.by(() => {
      if (selected === null) return null;
      const ids = new Set([selected]);
      for (const link of shownLinks) {
        if (link.source === selected) ids.add(link.target);
        if (link.target === selected) ids.add(link.source);
      }
      return ids;
    });

    /** 一条连线的路径、终点处的方向（画箭头）与中点（写标签） */
    function linkGeometry(source: PlacedNode, target: PlacedNode, arrow: boolean) {
      const tail = arrow ? ARROW : 0;
      if (layered()) {
        // 分层：沿方向的 S 形曲线，两端从节点的边上出发
        const horizontal = direction === 'LR';
        const [sx, sy] = horizontal
          ? [source.x + source.size / 2, source.y]
          : [source.x, source.y + source.size / 2];
        const [tx, ty] = horizontal
          ? [target.x - target.size / 2 - tail, target.y]
          : [target.x, target.y - target.size / 2 - tail];
        const d = horizontal
          ? `M${svgNumber(sx)},${svgNumber(sy)}C${svgNumber((sx + tx) / 2)},${svgNumber(sy)},${svgNumber((sx + tx) / 2)},${svgNumber(ty)},${svgNumber(tx)},${svgNumber(ty)}`
          : `M${svgNumber(sx)},${svgNumber(sy)}C${svgNumber(sx)},${svgNumber((sy + ty) / 2)},${svgNumber(tx)},${svgNumber((sy + ty) / 2)},${svgNumber(tx)},${svgNumber(ty)}`;
        return {
          d,
          end: [tx, ty] as const,
          angle: horizontal ? 0 : Math.PI / 2,
          middle: [(sx + tx) / 2, (sy + ty) / 2] as const,
        };
      }
      // 其余：微微弯曲的二次曲线（相向的两条不重叠），两端退到节点的边上
      const dx = target.x - source.x;
      const dy = target.y - source.y;
      const length = Math.hypot(dx, dy) || 1;
      const control = [
        (source.x + target.x) / 2 - (dy / length) * length * 0.12,
        (source.y + target.y) / 2 + (dx / length) * length * 0.12,
      ] as const;
      const toward = (
        from: readonly [number, number],
        to: readonly [number, number],
        distance: number,
      ) => {
        const ux = to[0] - from[0];
        const uy = to[1] - from[1];
        const norm = Math.hypot(ux, uy) || 1;
        return [from[0] + (ux / norm) * distance, from[1] + (uy / norm) * distance] as const;
      };
      const start = toward([source.x, source.y], control, source.size / 2);
      const end = toward([target.x, target.y], control, target.size / 2 + tail);
      const d = `M${svgNumber(start[0])},${svgNumber(start[1])}Q${svgNumber(control[0])},${svgNumber(control[1])},${svgNumber(end[0])},${svgNumber(end[1])}`;
      return {
        d,
        end,
        angle: Math.atan2(target.y - control[1], target.x - control[0]),
        middle: [
          (start[0] + 2 * control[0] + end[0]) / 4,
          (start[1] + 2 * control[1] + end[1]) / 4,
        ] as const,
      };
    }

    const onPointermove = (event: PointerEvent) =>
      (hovered = chartPointerHit(event, ['node', 'link'], viewport.value));

    function onClick(event: MouseEvent) {
      const hit = chartHit(event, ['node']);
      if (!hit) {
        selected = null;
        return;
      }
      const node = placed[hit.index];
      if (!node) return;
      selected = node.id;
      onItemClick?.(nodes[node.index]!, node.index);
    }

    function renderPanels() {
      if (!framed()) return null;
      const s = parts();
      return (groups ?? []).map((group) => {
        const members = placed.filter((node) => node.group === group.id);
        if (!members.length) return null;
        const half = (node: PlacedNode) =>
          Math.max(node.size / 2, Math.min(LABEL_MAX, area.measure(node.label)) / 2);
        const x0 = Math.min(...members.map((node) => node.x - half(node))) - PANEL_PAD;
        const x1 = Math.max(...members.map((node) => node.x + half(node))) + PANEL_PAD;
        const y0 =
          Math.min(...members.map((node) => node.y - node.size / 2)) - PANEL_PAD - PANEL_TITLE;
        const y1 =
          Math.max(
            ...members.map((node) => node.y + node.size / 2 + LINE * (node.sublabel ? 2 : 1) + 4),
          ) + PANEL_PAD;
        return (
          <g key={group.id} {...elementProps(s.panel)}>
            <rect
              {...chartNode<'rect'>(
                s.panelBox,
                [
                  s.panelBox.sx,
                  chartSvgStyles.stroke(groupColors.get(group.id) ?? colors.borderMuted),
                ],
                itemPart(propsPanelBox, group),
                {
                  x: svgNumber(x0),
                  y: svgNumber(y0),
                  width: svgNumber(x1 - x0),
                  height: svgNumber(y1 - y0),
                  rx: 8,
                },
              )}
            />
            <text
              {...chartNode<'text'>(
                s.panelLabel,
                s.panelLabel.sx,
                itemPart(propsPanelLabel, group),
                {
                  x: svgNumber(x0 + 10),
                  y: svgNumber(y0 + PANEL_TITLE / 2 + 2),
                  'dominant-baseline': 'central',
                },
              )}
            >
              {area.truncate(group.label, x1 - x0 - 20)}
            </text>
          </g>
        );
      });
    }

    function renderLinks() {
      const withArrows = arrows ?? layered();
      // 实线、虚线各取一次部件层，不按条重算
      const solid = parts();
      const dashed = parts({ dashed: true });
      return shownLinks.map((link, index) => {
        const s = link.dashed ? dashed : solid;
        const source = placedById.get(link.source)!;
        const target = placedById.get(link.target)!;
        if (source === target) return null;
        const amount = amounts[index];
        const width = amount === undefined || maxAmount === 0 ? 1.5 : 1 + (5 * amount) / maxAmount;
        const color = link.color ? resolveColor(link.color, 0) : colors.borderStrong;
        const { d, end, angle, middle } = linkGeometry(source, target, withArrows);
        const faded = connected !== null && link.source !== selected && link.target !== selected;
        const arrowSize = ARROW + width;
        const arrowPath = () => {
          const [ex, ey] = end;
          const tipX = ex + Math.cos(angle) * arrowSize;
          const tipY = ey + Math.sin(angle) * arrowSize;
          const side = arrowSize * 0.55;
          const nx = -Math.sin(angle) * side;
          const ny = Math.cos(angle) * side;
          return `M${svgNumber(tipX)},${svgNumber(tipY)}L${svgNumber(ex + nx)},${svgNumber(ey + ny)}L${svgNumber(ex - nx)},${svgNumber(ey - ny)}Z`;
        };
        return (
          <g
            key={`${link.source}->${link.target}:${index}`}
            {...elementProps({
              ...s.linkGroup,
              sx: [s.linkGroup.sx, faded && chartSvgStyles.dimmed],
            })}
          >
            <path
              {...chartNode<'path'>(
                s.link,
                [s.link.sx, chartSvgStyles.stroke(color)],
                itemPart(propsLink, link),
                { 'data-link': index, d, 'stroke-width': svgNumber(width) },
              )}
            />
            {withArrows && (
              <path
                {...chartNode<'path'>(
                  s.linkArrow,
                  [s.linkArrow.sx, chartSvgStyles.fill(color)],
                  itemPart(propsLinkArrow, link),
                  { d: arrowPath() },
                )}
              />
            )}
            {link.label && (
              <g
                transform={`translate(${svgNumber(middle[0])},${svgNumber(middle[1])})`}
                {...css.attrs(chartSvgStyles.noPointer)}
              >
                <rect
                  {...chartNode<'rect'>(
                    s.linkLabelBox,
                    s.linkLabelBox.sx,
                    itemPart(propsLinkLabelBox, link),
                    {
                      x: -area.measure(link.label) / 2 - 4,
                      y: -9,
                      width: area.measure(link.label) + 8,
                      height: 18,
                      rx: 4,
                    },
                  )}
                />
                <text
                  {...chartNode<'text'>(
                    s.linkLabel,
                    s.linkLabel.sx,
                    itemPart(propsLinkLabel, link),
                    { 'text-anchor': 'middle', 'dominant-baseline': 'central' },
                  )}
                >
                  {link.label}
                </text>
              </g>
            )}
          </g>
        );
      });
    }

    function renderNodes() {
      const normal = parts();
      return placed.map((node, index) => {
        const faded = connected !== null && !connected.has(node.id);
        const s = selected === node.id ? parts({ selected: true }) : normal;
        const shape = node.shape ?? 'circle';
        return (
          <g
            key={node.id}
            data-node={index}
            transform={`translate(${svgNumber(node.x)},${svgNumber(node.y)})`}
            {...elementProps({ ...s.node, sx: [s.node.sx, faded && chartSvgStyles.dimmed] })}
          >
            <path
              {...chartNode<'path'>(
                s.nodeShape,
                [s.nodeShape.sx, chartSvgStyles.fill(node.fill)],
                itemPart(propsNodeShape, node),
                { d: shapePath(shape, node.size) },
              )}
            />
            <text
              {...chartNode<'text'>(s.nodeLabel, s.nodeLabel.sx, itemPart(propsNodeLabel, node), {
                y: node.size / 2 + 4,
                'text-anchor': 'middle',
                'dominant-baseline': 'hanging',
              })}
            >
              {area.truncate(node.label, LABEL_MAX)}
            </text>
            {node.sublabel && (
              <text
                {...chartNode<'text'>(
                  s.nodeSublabel,
                  s.nodeSublabel.sx,
                  itemPart(propsNodeSublabel, node),
                  {
                    y: node.size / 2 + 4 + LINE,
                    'text-anchor': 'middle',
                    'dominant-baseline': 'hanging',
                  },
                )}
              >
                {area.truncate(node.sublabel, LABEL_MAX)}
              </text>
            )}
          </g>
        );
      });
    }

    const tip = (): ChartTip | null => {
      const current = hovered;
      if (!tooltip || !current) return null;
      if (current.kind === 'node') {
        const node = placed[current.index];
        if (!node) return null;
        return {
          x: current.x,
          y: current.y,
          content: chartTooltip(node.label, [
            ...(node.sublabel ? [{ label: node.sublabel, color: 'transparent', value: '' }] : []),
            { label: lang.chartDegree(degree.get(node.id) ?? 0), color: node.fill, value: '' },
          ]),
        };
      }
      const link = shownLinks[current.index];
      if (!link) return null;
      const source = placedById.get(link.source)!;
      return {
        x: current.x,
        y: current.y,
        content: chartTooltip(
          lang.chartFlowLabel(source.label, placedById.get(link.target)!.label),
          [
            ...(link.value === undefined
              ? []
              : [{ label: lang.chartValue, color: source.fill, value: valueText(link.value) }]),
            ...(link.label ? [{ label: link.label, color: 'transparent', value: '' }] : []),
          ],
        ),
      };
    };

    function renderPlot() {
      const s = parts();
      return (
        <div
          {...elementProps(s.viewport)}
          {...(zoom ? view.viewportProps : {})}
          ref={(element) => (viewport.value = element as HTMLElement | null)}
          onPointermove={(event: PointerEvent) => {
            // 平移缩放也要指针移动（两指捏合）：两个都调
            if (zoom) (view.viewportProps.onPointermove as (event: PointerEvent) => void)(event);
            onPointermove(event);
          }}
          onPointerleave={() => (hovered = null)}
        >
          <svg
            {...chartNode<'svg'>(s.svg, s.svg.sx, propsSvg, {
              width: area.width,
              height: area.height,
              onClick,
            })}
          >
            <rect
              {...chartNode<'rect'>(s.background, s.background.sx, propsBackground, {
                width: area.width,
                height: area.height,
              })}
            />
            <g
              transform={`translate(${svgNumber(view.x)} ${svgNumber(view.y)}) scale(${svgNumber(view.scale)})`}
            >
              <g {...elementProps(s.content)}>
                {renderPanels()}
                {renderLinks()}
                {renderNodes()}
              </g>
            </g>
          </svg>
          <ChartTooltipBox tip={tip()} width={area.width} />
          {/* 只给指针用户的提示（读屏不用滚轮缩放）：浮在绘图区右上角，不挤动布局 */}
          {wheelHint && <span {...elementProps(s.wheelHint)}>{lang.chartZoomWheelHint}</span>}
        </div>
      );
    }

    return () => (
      <ChartFrame
        {...rest}
        unit={unit}
        height={height}
        legend={[]}
        hiddenKeys={[]}
        onLegendToggle={() => {}}
        loading={loading}
        skeleton={<Skeleton shape="fill" sx={ui().parts.skeleton.sx} />}
        isEmpty={nodes.length === 0}
        empty={empty}
        actions={
          zoom ? (
            <ZoomControls
              scale={view.scale}
              showLevel={false}
              onZoomIn={() => view.zoomIn()}
              onZoomOut={() => view.zoomOut()}
              onFit={() => view.reset()}
              propsButton={propsControl}
            />
          ) : undefined
        }
        clickable={onItemClick != null}
        table={{
          columns: [lang.chartLink, unit ? `${lang.chartValue}（${unit}）` : lang.chartValue],
          rows: shownLinks.map((link) => ({
            header: lang.chartFlowLabel(labelOf(link.source), labelOf(link.target)),
            cells: [
              [
                link.value === undefined ? '' : format.number(link.value, valueFormat),
                link.label ?? '',
              ]
                .filter(Boolean)
                .join(' · ') || lang.emptyValue,
            ],
          })),
        }}
        plotRef={area.ref}
        plot={area.ready ? renderPlot() : null}
      />
    );
  },
);
