/**
 * 可以定制的组件：一处登记，createUi / Provider 的 `components` 按它检查类型，`ComponentDefaults`（defaults.ts）
 * 与 `ComponentStyles`（styles.ts）都从这里推出。键是组件配方的 `name`（`css.recipe({ name: 'Button' })`，
 * 也是 useDefaults 的名字），useRecipe 只收登记过名字的配方，写错名字时类型检查报错。
 *
 *   createUi({
 *     components: {
 *       Button: {
 *         defaults: { variant: 'outline', radius: 'full' },              // 档位的默认值
 *         styles: { root: { letterSpacing: '0.02em' } },                  // 追加在组件自己的样式之后
 *         variants: { variant: { outline: { root: { borderStyle: 'dashed' } } } },  // 某个档位取值的样式
 *       },
 *     },
 *   })
 *
 * 新的配方组件在 UiComponents 里加一行：部件类型取配方的 `<组件>Part`，档位选项取组件的 `<组件>Options`。
 */
import type { PartStyles, Recipe, RecipeExtension } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { AlertOptions, AlertPart } from '../feedback/Alert';
import type { AvatarOptions, AvatarPart } from '../display/media/Avatar';
import type { ChartPart } from '../charts/plot';
import type { DonutChartOptions, DonutChartPart } from '../charts/DonutChart';
import type { RadarChartPart } from '../charts/RadarChart';
import type { ChordChartOptions, ChordChartPart } from '../charts/ChordChart';
import type { SankeyChartOptions, SankeyChartPart } from '../charts/SankeyChart';
import type { TreemapChartOptions, TreemapChartPart } from '../charts/TreemapChart';
import type { FunnelChartPart } from '../charts/FunnelChart';
import type { TimelineChartPart } from '../charts/TimelineChart';
import type { GraphChartOptions, GraphChartPart } from '../charts/GraphChart';
import type { MapChartPart } from '../charts/MapChart';
import type { HeatmapChartOptions, HeatmapChartPart } from '../charts/HeatmapChart';
import type { CalendarHeatmapOptions, CalendarHeatmapPart } from '../charts/CalendarHeatmap';
import type { BoxPlotChartOptions, BoxPlotChartPart } from '../charts/BoxPlotChart';
import type { SunburstChartOptions, SunburstChartPart } from '../charts/SunburstChart';
import type { XYChartPart } from '../charts/XYChart';
import type { ScatterChartPart } from '../charts/ScatterChart';
import type { WaterfallChartPart } from '../charts/WaterfallChart';
import type { DiagramControlsOptions, DiagramControlsPart } from '../diagram/DiagramControls';
import type { DiagramLanesPart } from '../diagram/DiagramLanes';
import type { DiagramMinimapOptions, DiagramMinimapPart } from '../diagram/DiagramMinimap';
import type { DiagramNodeOptions, DiagramNodePart } from '../diagram/DiagramNode';
import type { DiagramPortNodeOptions, DiagramPortNodePart } from '../diagram/DiagramPortNode';
import type { DiagramPart, DiagramViewOptions } from '../diagram/Diagram';
import type { ThreeCanvasOptions, ThreeCanvasPart } from '../three/core/ThreeCanvas';
import type { EffectSurfacePart } from '../three/core/EffectSurface';
import type { ConfettiPart } from '../three/effects/Confetti';
import type { GlobePart } from '../three/globe/Globe';
import type { ModelViewerPart } from '../three/model/ModelViewer';
import type { CodeGroupPart } from '../docs-kit/CodeGroup';
import type { CodePreviewOptions, CodePreviewPart } from '../docs-kit/CodePreview';
import type { ColorSwatchPart } from '../docs-kit/ColorSwatch';
import type { DocArticlePart } from '../docs-kit/DocArticle';
import type { PropsTablePart } from '../docs-kit/PropsTable';
import type { TextTablePart } from '../docs-kit/TextTable';
import type { AppShellBrandPart, AppShellOptions, AppShellPart } from '../patterns/AppShell';
import type { FilterBarOptions, FilterBarPart } from '../patterns/FilterBar';
import type { NotificationCenterPart, NotificationListPart } from '../patterns/NotificationCenter';
import type { BadgeOptions, BadgePart } from '../base/badge-styles';
import type { ButtonOptions, ButtonPart } from '../base/button-core';
import type { CalendarOptions, CalendarPart } from '../date/CalendarView';
import type { CardOptions, CardPart } from '../display/Card';
import type { CodeBlockOptions, CodeBlockPart } from '../base/CodeBlock';
import type { CountdownOptions, CountdownPart } from '../date/Countdown';
import type { ChoiceOptions, ChoicePart, ChoiceStates } from '../input/choice/choice-styles';
import type { SelectPart, SelectStates } from '../input/select/Select';
import type { TextareaPart, TextareaStates } from '../input/text/Textarea';
import type { OtpFieldPart, OtpFieldStates } from '../input/text/OtpField';
import type { CascaderPart, CascaderStates } from '../input/select/Cascader';
import type { ColorFieldPart } from '../input/color/ColorField';
import type { NativeSelectPart, NativeSelectStates } from '../input/select/NativeSelect';
import type { RatingOptions, RatingPart } from '../input/choice/Rating';
import type { ToggleGroupOptions, ToggleGroupPart } from '../input/choice/ToggleGroup';
import type { SliderOptions, SliderPart } from '../input/choice/Slider';
import type { ListboxPart } from '../input/select/Listbox';
import type { ColorPickerOptions, ColorPickerPart } from '../input/color/ColorPicker';
import type { GradientFieldOptions, GradientFieldPart } from '../input/color/GradientField';
import type { FileDropPart } from '../input/media/FileDrop';
import type { SignaturePadOptions, SignaturePadPart } from '../input/media/SignaturePad';
import type { ImageCropperOptions, ImageCropperPart } from '../input/media/ImageCropper';
import type { ImageRegionsPart } from '../input/media/ImageRegions';
import type { ControlGroupPart } from '../input/ControlGroup';
import type { CurveFieldOptions, CurveFieldPart } from '../input/CurveField';
import type { ConditionBuilderPart } from '../input/ConditionBuilder';
import type { TrackTimelineOptions, TrackTimelinePart } from '../input/TrackTimeline';
import type { PopoverOptions, PopoverPart } from '../overlay/Popover';
import type { PopconfirmOptions, PopconfirmPart } from '../overlay/Popconfirm';
import type { ErrorBoundaryPart } from '../feedback/ErrorBoundary';
import type { QuantityPart, QuantityStates } from '../input/text/Quantity';
import type { ThemeSwitcherPart } from '../patterns/ThemeSwitcher';
import type { ThemeCustomizerPart } from '../theme-customize/ThemeCustomizer';
import type { TooltipOptions, TooltipPart } from '../overlay/Tooltip';
import type { HoverCardOptions, HoverCardPart } from '../overlay/HoverCard';
import type { CommandPalettePart } from '../overlay/CommandPalette';
import type { LightboxPart } from '../overlay/Lightbox';
import type { BreadcrumbsOptions, BreadcrumbsPart } from '../navigation/Breadcrumbs';
import type { PaginationOptions, PaginationPart } from '../navigation/Pagination';
import type { PaginationBarOptions, PaginationBarPart } from '../navigation/PaginationBar';
import type { PageJumpOptions, PageJumpPart } from '../navigation/PageJump';
import type { PagerPart } from '../navigation/Pager';
import type { PageSizeSelectOptions, PageSizeSelectPart } from '../navigation/PageSizeSelect';
import type { SkipLinkPart } from '../navigation/SkipLink';
import type { TableOfContentsPart } from '../navigation/TableOfContents';
import type { StepsOptions, StepsPart } from '../navigation/Steps';
import type { NavBarPart } from '../navigation/NavBar';
import type { ValueChangePart } from '../display/data/ValueChange';
import type { FigureOptions, FigurePart } from '../display/media/Figure';
import type { EmbedOptions, EmbedPart } from '../display/media/Embed';
import type { CollapsePart } from '../display/disclosure/Collapse';
import type { AccordionOptions, AccordionPart } from '../display/disclosure/Accordion';
import type { EllipsisOptions, EllipsisPart } from '../display/disclosure/Ellipsis';
import type { AnimatedNumberOptions, AnimatedNumberPart } from '../display/data/AnimatedNumber';
import type { DescriptionsOptions, DescriptionsPart } from '../display/data/Descriptions';
import type { ProportionBarOptions, ProportionBarPart } from '../display/data/ProportionBar';
import type { GaugePart } from '../display/data/Gauge';
import type { SparklineOptions, SparklinePart } from '../display/data/Sparkline';
import type { FieldCompareOptions, FieldComparePart } from '../display/data/FieldCompare';
import type { JsonViewerOptions, JsonViewerPart } from '../display/data/JsonViewer';
import type { ChecklistOptions, ChecklistPart } from '../display/list/Checklist';
import type { ItemListOptions, ItemListPart } from '../display/list/ItemList';
import type { InfiniteListStatusPart } from '../display/list/InfiniteListStatus';
import type { SortableOptions, SortablePart } from '../display/list/Sortable';
import type { VirtualListOptions, VirtualListPart } from '../display/list/VirtualList';
import type { TreeOptions, TreePart } from '../display/list/Tree';
import type { QRCodeOptions, QRCodePart } from '../display/media/QRCode';
import type { CarouselOptions, CarouselPart } from '../display/media/Carousel';
import type { ImageOptions, ImagePart } from '../display/media/Image';
import type { VideoOptions, VideoPart } from '../display/media/Video';
import type { MarqueeOptions, MarqueePart } from '../display/Marquee';
import type { SelectionBarPart } from '../table/SelectionBar';
import type { ColumnSettingsPart } from '../table/ColumnSettings';
import type { ColumnHeaderActionsPart } from '../table/ColumnHeaderActions';
import type { FieldOptions, FieldPart, LabelPart } from '../form/Field';
import type { FormErrorSummaryPart } from '../form/FormErrorSummary';
import type { FormSectionOptions, FormSectionPart } from '../form/FormSection';
import type { PropertyGridPart } from '../form/PropertyGrid';
import type { SchemaFormPart } from '../form/SchemaForm';
import type { SchemaViewPart } from '../form/SchemaView';
import type { PickerPart } from '../date/picker-popover';
import type { DateSegmentGroupPart } from '../date/DateSegmentGroup';
import type { CalendarBoardOptions, CalendarBoardPart } from '../date/CalendarBoard';
import type { BannerOptions, BannerPart } from '../feedback/Banner';
import type { LoadingBarPart } from '../feedback/LoadingBar';
import type { LoadingOverlayOptions, LoadingOverlayPart } from '../feedback/LoadingOverlay';
import type { SkeletonPart } from '../feedback/Skeleton';
import type { SkeletonTextOptions, SkeletonTextPart } from '../feedback/SkeletonText';
import type { ScrollAreaOptions, ScrollAreaPart } from '../layout/ScrollArea';
import type { SplitterOptions, SplitterPart } from '../layout/Splitter';
import type { AffixOptions, AffixPart } from '../layout/Affix';
import type { AsideLayoutOptions, AsideLayoutPart } from '../layout/AsideLayout';
import type { FloatButtonPart } from '../layout/FloatButton';
import type { ResizeHandleOptions, ResizeHandlePart } from '../layout/ResizeHandle';
import type { ActionBarOptions, ActionBarPart } from '../patterns/ActionBar';
import type { AuthLayoutPart } from '../patterns/AuthLayout';
import type { PageHeaderOptions, PageHeaderPart } from '../patterns/PageHeader';
import type { StepsFormPart } from '../patterns/StepsForm';
import type { QueryTablePart } from '../patterns/QueryTable';
import type { KanbanBoardOptions, KanbanBoardPart } from '../patterns/KanbanBoard';
import type { DataImportPart } from '../patterns/DataImport';
import type { CommentComposerPart, CommentThreadPart } from '../patterns/CommentThread';
import type { SlideCaptchaPart } from '../patterns/SlideCaptcha';
import type { WorkbenchPart } from '../patterns/Workbench';
import type { WatermarkOptions, WatermarkPart } from '../display/media/Watermark';
import type {
  PeoplePickerPanelOptions,
  PeoplePickerPanelPart,
} from '../input/people/PeoplePickerPanel';
import type { ControlOptions, InputPart } from '../input/control';
import type { DataTableOptions, DataTablePart } from '../table/table-styles';
import type { DialogOptions, DialogPart } from '../overlay/Dialog';
import type { DrawerOptions, DrawerPart } from '../overlay/Drawer';
import type { EmptyOptions, EmptyPart } from '../feedback/Empty';
import type { CodePart } from '../base/Code';
import type { AbbrPart } from '../base/Abbr';
import type { BlockquotePart } from '../base/Blockquote';
import type { ButtonGroupOptions, ButtonGroupPart } from '../base/ButtonGroup';
import type { KbdPart } from '../base/Kbd';
import type { ZoomControlsOptions, ZoomControlsPart } from '../navigation/ZoomControls';
import type { DragHandlePart } from '../base/DragHandle';
import type { MarkPart } from '../base/Mark';
import type { SpinnerPart } from '../base/Spinner';
import type { AvatarGroupOptions, AvatarGroupPart } from '../display/media/AvatarGroup';
import type { ListPopoverPart } from '../input/select/ListPopover';
import type { SelectedTagsPart } from '../input/select/SelectedTags';
import type { CharacterCountPart } from '../input/text/CharacterCount';
import type { MentionsPart } from '../input/text/Mentions';
import type { NumberRangeFieldPart } from '../input/text/NumberRangeField';
import type { InlineEditOptions, InlineEditPart } from '../input/text/InlineEdit';
import type { ColumnTablePart } from '../table/ColumnTable';
import type { PivotTableOptions, PivotTablePart } from '../table/PivotTable';
import type { IconOptions, IconPart } from '../base/Icon';
import type { StatusDotOptions, StatusDotPart } from '../base/StatusDot';
import type { IndicatorOptions, IndicatorPart } from '../base/Indicator';
import type { LinkOptions, LinkPart } from '../base/Link';
import type { MenuOptions, MenuPart } from '../overlay/Menu';
import type { NavListOptions, NavListPart } from '../navigation/NavList';
import type { ToasterOptions, ToasterPart } from '../feedback/Toast';
import type { ProgressOptions, ProgressPart } from '../feedback/Progress';
import type { ResultOptions, ResultPart } from '../feedback/Result';
import type { TablePart } from '../table/Table';
import type { TabListPart, TabPart, TabsOptions } from '../navigation/Tabs';
import type { ToolbarOptions, ToolbarPart } from '../navigation/Toolbar';
import type { StatOptions, StatPart } from '../display/data/Stat';
import type { TimelineOptions, TimelinePart } from '../display/list/Timeline';
import type { TourOptions, TourPart } from '../overlay/Tour';
import type { TransferOptions, TransferPart } from '../input/select/Transfer';
import type { UploadOptions, UploadPart } from '../input/media/Upload';
import type { UserButtonOptions, UserButtonPart } from '../display/UserButton';
import { useDefaults, type ComponentDefaults, type ResolvedDefaults } from './defaults';
import { useRecipe, type ComponentStyles, type PartLayer } from './styles';
import { useConfig } from './context';

/** 档位取值在配置里的键：布尔档位写 'true' / 'false' */
type ValueKey<T> = T extends boolean
  ? 'true' | 'false'
  : T extends string | number
    ? `${T}`
    : never;

/** 档位的样式：档位名 → 取值 → 各部件的样式。已有的取值追加在组件的样式之后，新的取值（扩展了档位接口后）只用这里的 */
export type VariantStyles<Part extends string, Options> = {
  readonly [Name in keyof Options]?: {
    readonly [Value in ValueKey<NonNullable<Options[Name]>>]?: PartStyles<Part>;
  };
};

/**
 * 一个组件的定制。States 是组件按自己的状态给的档位（勾选、出错、是哪一种控件）：
 * 可以对它们写样式（variants），但不进默认值（defaults）
 */
export interface ComponentConfig<
  Part extends string,
  Options extends object,
  States extends object = Record<never, never>,
> {
  /** 档位的默认值：组件上显式写的 prop > 最近一层 Provider > createUi > 组件自己的默认值 */
  defaults?: Options;
  /** 各部件追加在组件自己样式之后的样式（`{ root: { letterSpacing: '0.02em' } }`） */
  styles?: PartStyles<Part>;
  /** 某个档位取值的样式：`{ variant: { outline: { root: { borderStyle: 'dashed' } } } }` */
  variants?: VariantStyles<Part, Options & States>;
}

/**
 * 可以定制的组件与它们的部件、档位；新的配方组件在这里登记。
 * 每个键的注释里出现的组件名（大写开头的英文词）表示“共用这个配方”：文档的 API 据此把它们标成可在这个键下定制。
 * 别的关系（跟着哪个的定制、是谁弹出的面板）用中文写，不写组件名，不然会把那个组件抢到这个键下
 */
export interface UiComponents {
  /** Button、LinkButton、IconButton、IconLinkButton 共用 */
  Button: ComponentConfig<
    ButtonPart,
    Partial<Pick<ButtonOptions, 'variant' | 'tone' | 'size' | 'radius'>>
  >;
  /** Badge、Tag 共用 */
  Badge: ComponentConfig<BadgePart, BadgeOptions>;
  /** Alert */
  Alert: ComponentConfig<AlertPart, AlertOptions>;
  /** Tabs 与其中的标签 */
  Tabs: ComponentConfig<TabPart, TabsOptions>;
  /** TabList：滚动按钮与新建按钮 */
  TabList: ComponentConfig<TabListPart, Record<never, never>>;
  /** Toolbar（停靠的工具条、状态栏也是它） */
  Toolbar: ComponentConfig<ToolbarPart, ToolbarOptions>;
  /** Link */
  Link: ComponentConfig<LinkPart, LinkOptions>;
  /** Icon（按钮、菜单项、标签里的图标也是它）：统一改线宽、尺寸 */
  Icon: ComponentConfig<IconPart, IconOptions>;
  /** StatusDot（列表、通知、图例里的状态色点） */
  StatusDot: ComponentConfig<StatusDotPart, StatusDotOptions>;
  /** Indicator */
  Indicator: ComponentConfig<IndicatorPart, IndicatorOptions>;
  /** Avatar（头像组的“+N”也取它的外层样式） */
  Avatar: ComponentConfig<AvatarPart, AvatarOptions>;
  /** AvatarGroup */
  AvatarGroup: ComponentConfig<AvatarGroupPart, AvatarGroupOptions>;
  /** Code（行内代码；CodeText 里的也是它）：没有外观选项，只改样式 */
  Code: ComponentConfig<CodePart, Record<never, never>>;
  /** Kbd */
  Kbd: ComponentConfig<KbdPart, Record<never, never>>;
  /** ZoomControls（画布、地图、网络图的缩放按钮也是它） */
  ZoomControls: ComponentConfig<ZoomControlsPart, ZoomControlsOptions>;
  /** DragHandle（可排序列表、看板、表格行、图片墙的把手也是它） */
  DragHandle: ComponentConfig<DragHandlePart, Record<never, never>>;
  /** Mark */
  Mark: ComponentConfig<MarkPart, Record<never, never>>;
  /** Abbr */
  Abbr: ComponentConfig<AbbrPart, Record<never, never>>;
  /** Blockquote */
  Blockquote: ComponentConfig<BlockquotePart, Record<never, never>>;
  /** Spinner（按钮、提示、加载遮罩里转的也是它） */
  Spinner: ComponentConfig<SpinnerPart, Record<never, never>>;
  /** ButtonGroup（组里按钮的外观跟着按钮的定制） */
  ButtonGroup: ComponentConfig<ButtonGroupPart, ButtonGroupOptions>;
  /** ListPopover（各种下拉、级联、树选择、提及的弹层面板都取它的样式） */
  ListPopover: ComponentConfig<ListPopoverPart, Record<never, never>>;
  /** SelectedTags（多选下拉前面那一排已选标签） */
  SelectedTags: ComponentConfig<SelectedTagsPart, Record<never, never>>;
  /** CharacterCount（输入框的字数计数也是它） */
  CharacterCount: ComponentConfig<CharacterCountPart, Record<never, never>>;
  /** Mentions、MentionText 共用 */
  Mentions: ComponentConfig<MentionsPart, Record<never, never>>;
  /** NumberRangeField */
  NumberRangeField: ComponentConfig<NumberRangeFieldPart, Record<never, never>>;
  /** InlineEdit */
  InlineEdit: ComponentConfig<InlineEditPart, InlineEditOptions>;
  /** ColumnTable（透视表渲染出来的也是它） */
  ColumnTable: ComponentConfig<ColumnTablePart, Record<never, never>>;
  /** PivotTable */
  PivotTable: ComponentConfig<PivotTablePart, PivotTableOptions>;
  /** CodeBlock（CodeGroup、示例的源码也是它） */
  CodeBlock: ComponentConfig<CodeBlockPart, CodeBlockOptions>;
  /** Calendar（CalendarView：Calendar、RangeCalendar、日期选择器的弹层；QuarterCalendar 也取它的样式） */
  Calendar: ComponentConfig<CalendarPart, CalendarOptions>;
  /** Countdown */
  Countdown: ComponentConfig<CountdownPart, CountdownOptions>;
  /** Card */
  Card: ComponentConfig<CardPart, CardOptions>;
  /** Progress（条形与环形） */
  Progress: ComponentConfig<ProgressPart, ProgressOptions>;
  /** Empty */
  Empty: ComponentConfig<EmptyPart, EmptyOptions>;
  /** Result */
  Result: ComponentConfig<ResultPart, ResultOptions>;
  /** Stat（StatGroup 里的每一个也是它） */
  Stat: ComponentConfig<StatPart, StatOptions>;
  /** Timeline */
  Timeline: ComponentConfig<TimelinePart, TimelineOptions>;
  /** Tour */
  Tour: ComponentConfig<TourPart, TourOptions>;
  /** UserButton */
  UserButton: ComponentConfig<UserButtonPart, UserButtonOptions>;
  /** Menu、ContextMenu 与其中的菜单项、子菜单 */
  Menu: ComponentConfig<MenuPart, MenuOptions>;
  /** NavList 与其中的 NavItem、NavGroup、NavSection（NavMenu 也是它们） */
  NavList: ComponentConfig<NavListPart, NavListOptions>;
  /** Toaster 与其中的每条通知（ToastItem） */
  Toaster: ComponentConfig<ToasterPart, ToasterOptions>;
  /** AppShell（patterns） */
  AppShell: ComponentConfig<AppShellPart, AppShellOptions>;
  /** AppShellBrand */
  AppShellBrand: ComponentConfig<AppShellBrandPart, Record<never, never>>;
  /** Transfer、TreeTransfer */
  Transfer: ComponentConfig<TransferPart, TransferOptions>;
  /** NotificationList（patterns；NotificationCenter 面板里的也是它） */
  NotificationList: ComponentConfig<NotificationListPart, Record<never, never>>;
  /** NotificationCenter（patterns）：铃铛与弹出层 */
  NotificationCenter: ComponentConfig<NotificationCenterPart, Record<never, never>>;
  /** FilterBar（patterns；QueryTable 的查询栏也是它） */
  FilterBar: ComponentConfig<FilterBarPart, FilterBarOptions>;
  /** Upload（列表与图片墙） */
  Upload: ComponentConfig<UploadPart, UploadOptions>;
  /** Dialog、AlertDialog 共用：dialog 元素与标题行、标题、关闭按钮、说明、正文、页脚 */
  Dialog: ComponentConfig<DialogPart, DialogOptions>;
  /** Popover：弹出层与箭头（气泡确认的弹出层也是它） */
  Popover: ComponentConfig<PopoverPart, PopoverOptions>;
  /** Popconfirm：问题、说明与按钮行 */
  Popconfirm: ComponentConfig<PopconfirmPart, PopconfirmOptions>;
  /** ErrorBoundary：默认的出错提示与重试按钮 */
  ErrorBoundary: ComponentConfig<ErrorBoundaryPart, Record<never, never>>;
  /** Quantity：外壳的宽度（输入框与按钮跟着 Input） */
  Quantity: ComponentConfig<QuantityPart, Record<never, never>, QuantityStates>;
  /** ThemeSwitcher：触发按钮 */
  ThemeSwitcher: ComponentConfig<ThemeSwitcherPart, Record<never, never>>;
  /** ThemeCustomizer：导出那一行的下载、重置按钮 */
  ThemeCustomizer: ComponentConfig<ThemeCustomizerPart, Record<never, never>>;
  /** Tooltip */
  Tooltip: ComponentConfig<TooltipPart, TooltipOptions>;
  /** HoverCard */
  HoverCard: ComponentConfig<HoverCardPart, HoverCardOptions>;
  /** CommandPalette */
  CommandPalette: ComponentConfig<CommandPalettePart, Record<never, never>>;
  /** Lightbox */
  Lightbox: ComponentConfig<LightboxPart, Record<never, never>>;
  /** Breadcrumbs */
  Breadcrumbs: ComponentConfig<BreadcrumbsPart, BreadcrumbsOptions>;
  /** Pagination（分页栏里的页码也是它） */
  Pagination: ComponentConfig<PaginationPart, PaginationOptions>;
  /** PaginationBar */
  PaginationBar: ComponentConfig<PaginationBarPart, PaginationBarOptions>;
  /** PageJump */
  PageJump: ComponentConfig<PageJumpPart, PageJumpOptions>;
  /** Pager */
  Pager: ComponentConfig<PagerPart, Record<never, never>>;
  /** PageSizeSelect */
  PageSizeSelect: ComponentConfig<PageSizeSelectPart, PageSizeSelectOptions>;
  /** SkipLink */
  SkipLink: ComponentConfig<SkipLinkPart, Record<never, never>>;
  /** TableOfContents */
  TableOfContents: ComponentConfig<TableOfContentsPart, Record<never, never>>;
  /** Steps */
  Steps: ComponentConfig<StepsPart, StepsOptions>;
  /** NavBar */
  NavBar: ComponentConfig<NavBarPart, Record<never, never>>;
  /** ValueChange */
  ValueChange: ComponentConfig<ValueChangePart, Record<never, never>>;
  /** Figure */
  Figure: ComponentConfig<FigurePart, FigureOptions>;
  /** Embed */
  Embed: ComponentConfig<EmbedPart, EmbedOptions>;
  /** Collapse（可折叠区块、手风琴的内容区也是它） */
  Collapse: ComponentConfig<CollapsePart, Record<never, never>>;
  /** Accordion 与其中的 AccordionItem */
  Accordion: ComponentConfig<AccordionPart, AccordionOptions>;
  /** Ellipsis */
  Ellipsis: ComponentConfig<EllipsisPart, EllipsisOptions>;
  /** AnimatedNumber */
  AnimatedNumber: ComponentConfig<AnimatedNumberPart, AnimatedNumberOptions>;
  /** Descriptions */
  Descriptions: ComponentConfig<DescriptionsPart, DescriptionsOptions>;
  /** ProportionBar */
  ProportionBar: ComponentConfig<ProportionBarPart, ProportionBarOptions>;
  /** Gauge */
  Gauge: ComponentConfig<GaugePart, Record<never, never>>;
  /** Sparkline */
  Sparkline: ComponentConfig<SparklinePart, SparklineOptions>;
  /** FieldCompare */
  FieldCompare: ComponentConfig<FieldComparePart, FieldCompareOptions>;
  /** JsonViewer */
  JsonViewer: ComponentConfig<JsonViewerPart, JsonViewerOptions>;
  /** Checklist */
  Checklist: ComponentConfig<ChecklistPart, ChecklistOptions>;
  /** ItemList、ItemListItem */
  ItemList: ComponentConfig<ItemListPart, ItemListOptions>;
  /** InfiniteListStatus */
  InfiniteListStatus: ComponentConfig<InfiniteListStatusPart, Record<never, never>>;
  /** Sortable */
  Sortable: ComponentConfig<SortablePart, SortableOptions>;
  /** VirtualList */
  VirtualList: ComponentConfig<VirtualListPart, VirtualListOptions>;
  /** Tree */
  Tree: ComponentConfig<TreePart, TreeOptions>;
  /** QRCode */
  QRCode: ComponentConfig<QRCodePart, QRCodeOptions>;
  /** Carousel */
  Carousel: ComponentConfig<CarouselPart, CarouselOptions>;
  /** Image、ImageGroup */
  Image: ComponentConfig<ImagePart, ImageOptions>;
  /** Video */
  Video: ComponentConfig<VideoPart, VideoOptions>;
  /** Marquee */
  Marquee: ComponentConfig<MarqueePart, MarqueeOptions>;
  /** SelectionBar */
  SelectionBar: ComponentConfig<SelectionBarPart, Record<never, never>>;
  /** ColumnSettings */
  ColumnSettings: ComponentConfig<ColumnSettingsPart, Record<never, never>>;
  /** ColumnFilterButton、ColumnMenuButton */
  ColumnHeaderActions: ComponentConfig<ColumnHeaderActionsPart, Record<never, never>>;
  /** Field */
  Field: ComponentConfig<FieldPart, FieldOptions>;
  /** Label */
  Label: ComponentConfig<LabelPart, Record<never, never>>;
  /** FormErrorSummary */
  FormErrorSummary: ComponentConfig<FormErrorSummaryPart, Record<never, never>>;
  /** FormSection */
  FormSection: ComponentConfig<FormSectionPart, FormSectionOptions>;
  /** PropertyGrid、PropertyEditor */
  PropertyGrid: ComponentConfig<PropertyGridPart, Record<never, never>>;
  /** SchemaFields、SchemaForm */
  SchemaForm: ComponentConfig<SchemaFormPart, Record<never, never>>;
  /** SchemaView */
  SchemaView: ComponentConfig<SchemaViewPart, Record<never, never>>;
  /** DatePicker、DateRangePicker、TimePicker */
  DatePicker: ComponentConfig<PickerPart, Record<never, never>>;
  /** DateSegmentGroup */
  DateSegmentGroup: ComponentConfig<DateSegmentGroupPart, Record<never, never>>;
  /** CalendarBoard */
  CalendarBoard: ComponentConfig<CalendarBoardPart, CalendarBoardOptions>;
  /** Banner */
  Banner: ComponentConfig<BannerPart, BannerOptions>;
  /** LoadingBar */
  LoadingBar: ComponentConfig<LoadingBarPart, Record<never, never>>;
  /** LoadingOverlay */
  LoadingOverlay: ComponentConfig<LoadingOverlayPart, LoadingOverlayOptions>;
  /** Skeleton */
  Skeleton: ComponentConfig<SkeletonPart, Record<never, never>>;
  /** SkeletonText */
  SkeletonText: ComponentConfig<SkeletonTextPart, SkeletonTextOptions>;
  /** ScrollArea、OverlayScrollbar、PageScrollbar */
  ScrollArea: ComponentConfig<ScrollAreaPart, ScrollAreaOptions>;
  /** Splitter */
  Splitter: ComponentConfig<SplitterPart, SplitterOptions>;
  /** Affix */
  Affix: ComponentConfig<AffixPart, AffixOptions>;
  /** AsideLayout */
  AsideLayout: ComponentConfig<AsideLayoutPart, AsideLayoutOptions>;
  /** FloatButton、FloatButtonGroup、BackTop */
  FloatButton: ComponentConfig<FloatButtonPart, Record<never, never>>;
  /** ResizeHandle */
  ResizeHandle: ComponentConfig<ResizeHandlePart, ResizeHandleOptions>;
  /** ActionBar */
  ActionBar: ComponentConfig<ActionBarPart, ActionBarOptions>;
  /** AuthLayout */
  AuthLayout: ComponentConfig<AuthLayoutPart, Record<never, never>>;
  /** PageHeader */
  PageHeader: ComponentConfig<PageHeaderPart, PageHeaderOptions>;
  /** StepsForm */
  StepsForm: ComponentConfig<StepsFormPart, Record<never, never>>;
  /** QueryTable */
  QueryTable: ComponentConfig<QueryTablePart, Record<never, never>>;
  /** KanbanBoard */
  KanbanBoard: ComponentConfig<KanbanBoardPart, KanbanBoardOptions>;
  /** DataImport */
  DataImport: ComponentConfig<DataImportPart, Record<never, never>>;
  /** CommentThread */
  CommentThread: ComponentConfig<CommentThreadPart, Record<never, never>>;
  /** CommentComposer */
  CommentComposer: ComponentConfig<CommentComposerPart, Record<never, never>>;
  /** SlideCaptcha */
  SlideCaptcha: ComponentConfig<SlideCaptchaPart, Record<never, never>>;
  /** Workbench */
  Workbench: ComponentConfig<WorkbenchPart, Record<never, never>>;
  /** 各种图表共用的外层、图例、绘图区、提示框（charts） */
  Chart: ComponentConfig<ChartPart, Record<never, never>>;
  /** DonutChart */
  DonutChart: ComponentConfig<DonutChartPart, DonutChartOptions>;
  /** RadarChart */
  RadarChart: ComponentConfig<RadarChartPart, Record<never, never>>;
  /** ChordChart */
  ChordChart: ComponentConfig<ChordChartPart, ChordChartOptions>;
  /** SankeyChart */
  SankeyChart: ComponentConfig<SankeyChartPart, SankeyChartOptions>;
  /** TreemapChart */
  TreemapChart: ComponentConfig<TreemapChartPart, TreemapChartOptions>;
  /** FunnelChart */
  FunnelChart: ComponentConfig<FunnelChartPart, Record<never, never>>;
  /** TimelineChart */
  TimelineChart: ComponentConfig<TimelineChartPart, Record<never, never>>;
  /** GraphChart */
  GraphChart: ComponentConfig<GraphChartPart, GraphChartOptions>;
  /** MapChart */
  MapChart: ComponentConfig<MapChartPart, Record<never, never>>;
  /** HeatmapChart */
  HeatmapChart: ComponentConfig<HeatmapChartPart, HeatmapChartOptions>;
  /** CalendarHeatmap */
  CalendarHeatmap: ComponentConfig<CalendarHeatmapPart, CalendarHeatmapOptions>;
  /** BoxPlotChart */
  BoxPlotChart: ComponentConfig<BoxPlotChartPart, BoxPlotChartOptions>;
  /** SunburstChart */
  SunburstChart: ComponentConfig<SunburstChartPart, SunburstChartOptions>;
  /** BarChart、LineChart、AreaChart、ComboChart、ScatterChart、WaterfallChart */
  XYChart: ComponentConfig<XYChartPart, Record<never, never>>;
  /** ScatterChart */
  ScatterChart: ComponentConfig<ScatterChartPart, Record<never, never>>;
  /** WaterfallChart */
  WaterfallChart: ComponentConfig<WaterfallChartPart, Record<never, never>>;
  /** DiagramControls */
  DiagramControls: ComponentConfig<DiagramControlsPart, DiagramControlsOptions>;
  /** DiagramLanes */
  DiagramLanes: ComponentConfig<DiagramLanesPart, Record<never, never>>;
  /** DiagramMinimap */
  DiagramMinimap: ComponentConfig<DiagramMinimapPart, DiagramMinimapOptions>;
  /** DiagramNode */
  DiagramNode: ComponentConfig<DiagramNodePart, DiagramNodeOptions>;
  /** DiagramPortNode */
  DiagramPortNode: ComponentConfig<DiagramPortNodePart, DiagramPortNodeOptions>;
  /** Diagram */
  Diagram: ComponentConfig<DiagramPart, DiagramViewOptions>;
  /** ThreeCanvas */
  ThreeCanvas: ComponentConfig<ThreeCanvasPart, ThreeCanvasOptions>;
  /** ShaderBackground、MeshGradient、AuroraBackground、ParticleField、WaveGrid、Confetti、Globe、ModelViewer 的外层 */
  EffectSurface: ComponentConfig<EffectSurfacePart, Record<never, never>>;
  /** Confetti */
  Confetti: ComponentConfig<ConfettiPart, Record<never, never>>;
  /** Globe */
  Globe: ComponentConfig<GlobePart, Record<never, never>>;
  /** ModelViewer */
  ModelViewer: ComponentConfig<ModelViewerPart, Record<never, never>>;
  /** CodeGroup */
  CodeGroup: ComponentConfig<CodeGroupPart, Record<never, never>>;
  /** CodePreview */
  CodePreview: ComponentConfig<CodePreviewPart, CodePreviewOptions>;
  /** ColorSwatch */
  ColorSwatch: ComponentConfig<ColorSwatchPart, Record<never, never>>;
  /** DocArticle、DocRow、DocSection */
  DocArticle: ComponentConfig<DocArticlePart, Record<never, never>>;
  /** PropsTable */
  PropsTable: ComponentConfig<PropsTablePart, Record<never, never>>;
  /** TextTable */
  TextTable: ComponentConfig<TextTablePart, Record<never, never>>;
  /** Watermark */
  Watermark: ComponentConfig<WatermarkPart, WatermarkOptions>;
  /** Drawer：部件同对话框 */
  Drawer: ComponentConfig<DrawerPart, DrawerOptions>;
  /** TextField、Textarea、NumberField、Select、Combobox、Cascader、TreeSelect、TagsInput、ColorField 与日期输入框的外壳共用 */
  Input: ComponentConfig<InputPart, ControlOptions>;
  /** Checkbox、Radio、Switch 与复选组、单选组共用 */
  Choice: ComponentConfig<ChoicePart, ChoiceOptions, ChoiceStates>;
  /** Select、Cascader、TreeSelect、PeoplePicker 共用（外壳跟着输入框的定制，这里是触发按钮、值、占位文字与搜索框） */
  Select: ComponentConfig<SelectPart, Record<never, never>, SelectStates>;
  /** Cascader 弹出层里的列与选项（触发框跟着选择框与输入框的定制） */
  Cascader: ComponentConfig<CascaderPart, Record<never, never>, CascaderStates>;
  /** ColorField（外壳跟着输入框的定制，弹出的面板跟着取色器的定制） */
  ColorField: ComponentConfig<ColorFieldPart, Record<never, never>>;
  /** OtpField（格子的外壳跟着输入框的定制） */
  OtpField: ComponentConfig<OtpFieldPart, Record<never, never>, OtpFieldStates>;
  /** Textarea（外壳跟着输入框的定制） */
  Textarea: ComponentConfig<TextareaPart, Record<never, never>, TextareaStates>;
  /** NativeSelect（外壳跟着输入框的定制） */
  NativeSelect: ComponentConfig<NativeSelectPart, Record<never, never>, NativeSelectStates>;
  /** Rating */
  Rating: ComponentConfig<RatingPart, RatingOptions>;
  /** ToggleGroup（组的底与滑块；项跟着按钮的定制） */
  ToggleGroup: ComponentConfig<ToggleGroupPart, ToggleGroupOptions>;
  /** Slider */
  Slider: ComponentConfig<SliderPart, SliderOptions>;
  /** Listbox（也是下拉选择、输入选择、级联的选项列表） */
  Listbox: ComponentConfig<ListboxPart, Record<never, never>>;
  /** ColorPicker（也是颜色输入弹出的面板） */
  ColorPicker: ComponentConfig<ColorPickerPart, ColorPickerOptions>;
  /** GradientField */
  GradientField: ComponentConfig<GradientFieldPart, GradientFieldOptions>;
  /** FileDrop（上传组件的拖放区也是它） */
  FileDrop: ComponentConfig<FileDropPart, Record<never, never>>;
  /** SignaturePad（外壳跟着输入框的定制） */
  SignaturePad: ComponentConfig<SignaturePadPart, SignaturePadOptions>;
  /** ImageCropper */
  ImageCropper: ComponentConfig<ImageCropperPart, ImageCropperOptions>;
  /** ImageRegions */
  ImageRegions: ComponentConfig<ImageRegionsPart, Record<never, never>>;
  /** ControlGroup */
  ControlGroup: ComponentConfig<ControlGroupPart, Record<never, never>>;
  /** CurveField */
  CurveField: ComponentConfig<CurveFieldPart, CurveFieldOptions>;
  /** ConditionBuilder */
  ConditionBuilder: ComponentConfig<ConditionBuilderPart, Record<never, never>>;
  /** TrackTimeline */
  TrackTimeline: ComponentConfig<TrackTimelinePart, TrackTimelineOptions>;
  /** PeoplePickerPanel（也是人员选择器弹出的面板） */
  PeoplePickerPanel: ComponentConfig<PeoplePickerPanelPart, PeoplePickerPanelOptions>;
  /** DataTable、TreeDataTable 共用 */
  DataTable: ComponentConfig<DataTablePart, DataTableOptions>;
  /** 静态表格 Table 及其行、单元格 */
  Table: ComponentConfig<TablePart, DataTableOptions>;
}

/** 可以定制的组件名 */
export type ComponentName = keyof UiComponents;

/** createUi / Provider 的 components：只写要定制的组件 */
export type ComponentsOptions = { readonly [Name in ComponentName]?: UiComponents[Name] };

/** 一个组件的部件名 */
export type PartOf<Name extends ComponentName> =
  UiComponents[Name] extends ComponentConfig<infer Part, object> ? Part : never;

/** 一个组件的档位选项 */
export type OptionsOf<Name extends ComponentName> = NonNullable<UiComponents[Name]['defaults']>;

const extensions = new WeakMap<object, RecipeExtension<string>>();

/** 一个组件的定制换成配方的扩展（styles → base），按配置对象记住：同一份配置反复传入时配方的缓存照样命中 @internal */
export function extensionOf(
  config: ComponentConfig<string, object>,
): RecipeExtension<string> | undefined {
  if (!config.styles && !config.variants) return undefined;
  let extension = extensions.get(config);
  if (!extension) {
    extension = {
      base: config.styles,
      variants: config.variants as RecipeExtension<string>['variants'],
    };
    extensions.set(config, extension);
  }
  return extension;
}

/**
 * components 拆成默认值与样式定制两份，交给 mergeDefaults、mergeStyles 按层合并（createUi、Provider 用）。
 * 旧的 defaults / styles 选项与它并存时排在它前面（同一层里 components 的盖过旧选项的）
 * @internal
 */
export function splitComponents(
  components: ComponentsOptions | undefined,
): { defaults: ComponentDefaults; styles: ComponentStyles } | undefined {
  if (!components) return undefined;
  const defaults: Record<string, object> = {};
  const styles: Record<string, RecipeExtension<string>> = {};
  for (const [name, config] of Object.entries(components) as [
    string,
    ComponentConfig<string, object>,
  ][]) {
    if (!config) continue;
    if (config.defaults) defaults[name] = config.defaults;
    const extension = extensionOf(config);
    if (extension) styles[name] = extension;
  }
  return { defaults: defaults as ComponentDefaults, styles: styles as ComponentStyles };
}

/**
 * 组件的外观：档位的默认值（createUi / Provider 的 `components.Xxx.defaults` 与组件自己的 fallback）加上配方与它的定制，
 * 一次调用。名字取自配方（只收登记过的），在 setup 里调用，渲染时调用返回的函数：
 *
 *   const ui = useComponent(alertRecipe, () => ({ variant, size, radius }), { variant: 'soft', radius: 'md' });
 *   return () => {
 *     const { options, parts } = ui({ tone });   // 参数：这次渲染的状态（不进默认值的档位，如 tone、extra）
 *     return <div {...mergeAttrs<'div'>(parts.root, rest)}>…</div>;
 *   };
 */
export function useComponent<
  P extends string,
  V,
  N extends ComponentName,
  Own extends OptionsOf<N>,
  const Fallback extends { [K in keyof Own]?: Exclude<Own[K], undefined> } = {},
>(
  recipe: Recipe<P, V, N>,
  read: () => Own,
  fallback?: Fallback,
): (state?: object) => {
  readonly options: ResolvedDefaults<Own, Fallback>;
  readonly parts: Readonly<Record<P, PartLayer>>;
} {
  if (!recipe.name)
    throw new Error('useComponent：配方要有 name（同 UiComponents 里登记的组件名）');
  // 配置只注入一次，默认值与样式共用（每个组件实例都走这里）
  const config = useConfig();
  const options = useDefaults(
    recipe.name,
    read as () => OptionsOf<N>,
    fallback,
    config,
  ) as () => ResolvedDefaults<Own, Fallback>;
  const parts = useRecipe(recipe, config);
  return (state) => {
    const resolved = options();
    return { options: resolved, parts: parts(state ? { ...resolved, ...state } : resolved) };
  };
}
