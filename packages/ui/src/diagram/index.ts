/**
 * 画布（子路径 `@zerodep-dev/vue-tsx-pro-ui/diagram`）：能平移、缩放的视口里摆放 HTML 节点与 SVG 连线，选择、框选、拖动、连线、键盘与读屏；
 * 标准节点 DiagramNode、节点图的节点 DiagramPortNode（端口按行排，portNodeLayout 算位置）、泳道 DiagramLanes、控制器 useDiagram、缩放按钮 DiagramControls、小地图 DiagramMinimap、
 * 导出 diagramToSvg / diagramToPng、分层自动排版 layoutLayers 与几何、路由工具。流程图、组织架构图、关系图都建在它上面。
 *
 *   import { Diagram, DiagramControls, DiagramNode, useDiagram } from '@zerodep-dev/vue-tsx-pro-ui/diagram';
 *
 * 不放在主入口：只有画图的页面用得到；文案自带中英文（messages.ts），别的语言在 Lang.messages.diagram 里补。
 */
export {
  Diagram,
  DiagramContext,
  diagramRecipe,
  type DiagramConnection,
  type DiagramDragModes,
  type DiagramEdgeItem,
  type DiagramGrids,
  type DiagramItemState,
  type DiagramNodeItem,
  type DiagramNodeMove,
  type DiagramPart,
  type DiagramProps,
  type DiagramReconnection,
  type DiagramRoutings,
  type DiagramSelection,
  type DiagramSelectionModes,
  type DiagramViewOptions,
} from './Diagram';
export {
  DiagramControls,
  diagramControlsRecipe,
  type DiagramControlsOptions,
  type DiagramControlsPart,
  type DiagramControlsPlacements,
  type DiagramControlsProps,
} from './DiagramControls';
export {
  DiagramLanes,
  diagramLanesRecipe,
  lanesExtent,
  type DiagramLane,
  type DiagramLanesLayout,
  type DiagramLanesPart,
  type DiagramLanesProps,
} from './DiagramLanes';
export {
  DiagramMinimap,
  diagramMinimapRecipe,
  type DiagramMinimapOptions,
  type DiagramMinimapPart,
  type DiagramMinimapPlacements,
  type DiagramMinimapProps,
} from './DiagramMinimap';
export {
  DiagramNode,
  diagramNodeRecipe,
  type DiagramNodeOptions,
  type DiagramNodePart,
  type DiagramNodeProps,
} from './DiagramNode';
export {
  DiagramPortNode,
  diagramPortNodeRecipe,
  portNodeLayout,
  type DiagramPortNodeOptions,
  type DiagramPortNodePart,
  type DiagramPortNodeProps,
  type PortNodeLayout,
  type PortNodeLayoutOptions,
  type PortNodePort,
} from './DiagramPortNode';
export {
  diagramInternals,
  useDiagram,
  type DiagramController,
  type DiagramInternals,
  type DiagramOptions,
} from './controller';
export { diagramToPng, diagramToSvg, type DiagramExportOptions } from './export';
export {
  alignToGuides,
  arrowHead,
  borderPoint,
  boundsOf,
  polylineMidpoint,
  polylinePath,
  rectAt,
  rectCenter,
  rectContains,
  rectFromCorners,
  rectsIntersect,
  trimEnd,
  type DiagramGuide,
  type DiagramNodeShape,
  type DiagramNodeShapes,
  type DiagramPoint,
  type DiagramRect,
  type DiagramShapeRect,
} from './geometry';
export {
  layoutLayers,
  type LayerEdge,
  type LayerNode,
  type LayerOptions,
  type PlacedLayerNode,
} from './layout';
export { diagramMessages, type DiagramMessages } from './messages';
export {
  bezierMidpoint,
  bezierPath,
  bezierRoute,
  portFraction,
  portPoint,
  portSide,
  type DiagramPortedNode,
  type DiagramPortItem,
} from './ports';
export {
  chooseSides,
  nearestSide,
  routeEdges,
  routeOrthogonal,
  sidePoint,
  simplify,
  straightRoute,
  type DiagramSide,
  type DiagramSides,
  type RouteEdge,
  type RouteEnd,
  type RouteOptions,
} from './route';
