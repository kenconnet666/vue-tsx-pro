/**
 * 图表（子路径 `@zerodep-dev/vue-tsx-pro-ui/charts`）：自己用 SVG 画，不依赖第三方图表库；比例尺、曲线、
 * 堆叠与各种布局（桑基、弦、矩形树、网络、地图投影）都是本目录里的精简实现。
 *
 *   import { BarChart, LineChart } from '@zerodep-dev/vue-tsx-pro-ui/charts';
 *
 * 主入口不导入图表：没用到图表的应用不打包这些代码。地图的地理数据在另一个子路径（`@zerodep-dev/vue-tsx-pro-ui/maps`）。
 */
export { AreaChart, type AreaChartProps } from './AreaChart';
export { BarChart, type BarChartOrientations, type BarChartProps } from './BarChart';
export {
  BoxPlotChart,
  boxPlotChartRecipe,
  type BoxPlotChartOptions,
  type BoxPlotChartPart,
  type BoxPlotChartParts,
  type BoxPlotChartProps,
  type BoxPlotItem,
  type BoxPlotStats,
  type BoxPlotWhiskers,
  type NumericListKey,
} from './BoxPlotChart';
export {
  CalendarHeatmap,
  calendarHeatmapRecipe,
  type CalendarHeatmapDay,
  type CalendarHeatmapOptions,
  type CalendarHeatmapPart,
  type CalendarHeatmapParts,
  type CalendarHeatmapProps,
} from './CalendarHeatmap';
export {
  ChordChart,
  chordChartRecipe,
  chordLayout,
  type ChordChartOptions,
  type ChordChartPart,
  type ChordChartParts,
  type ChordChartProps,
  type ChordGroup,
  type ChordInputLink,
  type ChordLink,
} from './ChordChart';
export { ComboChart, type ComboChartProps, type ComboSeries } from './ComboChart';
export {
  DonutChart,
  donutChartRecipe,
  type DonutChartOptions,
  type DonutChartPart,
  type DonutChartParts,
  type DonutChartProps,
  type DonutChartSlice,
} from './DonutChart';
export {
  FunnelChart,
  funnelChartRecipe,
  type FunnelChartPart,
  type FunnelChartParts,
  type FunnelChartProps,
  type FunnelStage,
  type FunnelStageItem,
} from './FunnelChart';
export {
  GraphChart,
  graphChartRecipe,
  graphLayout,
  type GraphChartGroup,
  type GraphChartLayouts,
  type GraphChartLink,
  type GraphChartNode,
  type GraphChartOptions,
  type GraphChartPart,
  type GraphChartParts,
  type GraphChartProps,
  type GraphChartShapes,
  type GraphLayoutInput,
  type GraphLayoutName,
  type GraphLayoutOptions,
} from './GraphChart';
export {
  HeatmapChart,
  heatmapChartRecipe,
  type HeatmapCell,
  type HeatmapChartOptions,
  type HeatmapChartPart,
  type HeatmapChartParts,
  type HeatmapChartProps,
} from './HeatmapChart';
export { HistogramChart, type HistogramBin, type HistogramChartProps } from './HistogramChart';
export { LineChart, type LineChartProps, type LineDots } from './LineChart';
export {
  MapChart,
  mapChartRecipe,
  placeLabels,
  rectsOverlap,
  type LabelAnchor,
  type LabelLayoutOptions,
  type LabelPlacement,
  type LabelRect,
  type MapArea,
  type MapChartFeature,
  type MapChartPart,
  type MapChartParts,
  type MapChartProps,
  type MapLink,
  type MapPoint,
  type MapProjections,
} from './MapChart';
export {
  RadarChart,
  radarChartRecipe,
  type RadarAxis,
  type RadarChartPart,
  type RadarChartParts,
  type RadarChartProps,
  type RadarPoint,
} from './RadarChart';
export {
  SankeyChart,
  sankeyChartRecipe,
  sankeyLayout,
  type SankeyAlign,
  type SankeyAligns,
  type SankeyChartOptions,
  type SankeyChartPart,
  type SankeyChartParts,
  type SankeyChartProps,
  type SankeyInputLink,
  type SankeyLayoutLink,
  type SankeyLayoutNode,
  type SankeyLayoutOptions,
} from './SankeyChart';
export {
  ScatterChart,
  scatterChartRecipe,
  type ScatterChartPart,
  type ScatterChartProps,
} from './ScatterChart';
export {
  SunburstChart,
  sunburstChartRecipe,
  type SunburstArc,
  type SunburstChartOptions,
  type SunburstChartPart,
  type SunburstChartParts,
  type SunburstChartProps,
  type SunburstNode,
} from './SunburstChart';
export {
  TimelineChart,
  timelineChartRecipe,
  type TimelineChartItem,
  type TimelineChartMarker,
  type TimelineChartPart,
  type TimelineChartParts,
  type TimelineChartProps,
  type TimelineChartSeries,
  type TimelineTime,
} from './TimelineChart';
export {
  groupTree,
  TreemapChart,
  treemapChartRecipe,
  treemapLayout,
  type TreemapChartOptions,
  type TreemapChartPart,
  type TreemapChartParts,
  type TreemapChartProps,
  type TreemapLayoutOptions,
  type TreemapNode,
} from './TreemapChart';
export {
  WaterfallChart,
  waterfallChartRecipe,
  waterfallRows,
  type WaterfallChartPart,
  type WaterfallChartProps,
  type WaterfallRow,
  type WaterfallStep,
} from './WaterfallChart';
export {
  XYChart,
  xyChartRecipe,
  type ChartAnnotation,
  type ChartAnnotationLabel,
  type ChartBand,
  type ChartSecondaryAxis,
  type ChartSkeletons,
  type ChartTarget,
  type XYChartContext,
  type XYChartKind,
  type XYChartLayers,
  type XYChartLayerState,
  type XYChartPart,
  type XYChartParts,
  type XYChartProps,
} from './XYChart';
export {
  flowData,
  resolveFlowNodes,
  type FlowLayoutLink,
  type FlowLink,
  type FlowNode,
  type ResolvedFlowNode,
} from './flow';
export {
  ChartFrame,
  chartTooltip,
  exportChartData,
  exportChartImage,
  serializeChartSvg,
  useChartValueText,
  type ChartFrameParts,
  type ChartFrameProps,
  type ChartLegendItem,
  type ChartTable,
  type ChartTooltipItem,
} from './frame';
export {
  createProjection,
  simplifyTopology,
  topologyBounds,
  topologyFeatures,
  type GeoPosition,
  type MapFeature,
  type MapGeoProjection,
  type MapProjectionName,
  type MapTopology,
  type MapTopologyObject,
  type ProjectionOptions,
  type Projector,
} from './geo';
export {
  chartAreas,
  chartBar,
  chartBars,
  chartDots,
  chartLines,
  stackValues,
  type ChartAreaOptions,
  type ChartBarOptions,
  type ChartLineOptions,
  type ChartMarkItem,
  type ChartMarkParts,
  type StackSegment,
} from './marks';
export {
  chartAxis,
  chartHit,
  chartPointerHit,
  chartRecipe,
  ChartTooltipBox,
  pointerIn,
  usePlotArea,
  usePlotSeen,
  type AxisTick,
  type ChartAxisOptions,
  type ChartAxisParts,
  type ChartHit,
  type ChartItemPart,
  type ChartPart,
  type ChartSwatchParts,
  type ChartTip,
  type ChartTooltipParts,
  type PlotArea,
  type PlotRect,
} from './plot';
export {
  alignedTicks,
  linearScale,
  linearTicks,
  niceDomain,
  niceStep,
  tickIncrement,
  timeTicks,
  type AlignedAxes,
  type AxisTicks,
  type LinearScale,
} from './scale';
export {
  resolveColor,
  resolveSeries,
  seriesNumber,
  seriesValue,
  type ChartColor,
  type ChartPaletteColor,
  type ChartSeries,
  type ChartToneColor,
  type NumericKey,
  type ResolvedSeries,
} from './series';
export {
  arcPath,
  areaPath,
  barPath,
  horizontalLinkPath,
  linePath,
  polarPoint,
  ribbonPath,
  type ArcShape,
  type BarEnd,
  type ChartPoint,
  type LineCurves,
} from './shape';
export { estimateTextWidth, truncateText } from './text-size';
