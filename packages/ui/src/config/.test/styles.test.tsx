// 组件的定制（Provider / createUi 的 components，旧的 defaults / styles）：默认值、追加样式、档位样式、内层盖过外层；
// 登记表与配方名一一对应；部件带 data-scope / data-part
import { describe, expect, it } from 'vitest';
import { Plus } from '@lucide/icons';
import { nextTick, ref } from 'vue';
import { alertRecipe } from '../../feedback/Alert';
import { partAttrs } from '../styles';
import { avatarRecipe } from '../../display/media/Avatar';
import { Badge } from '../../base/Badge';
import { badgeRecipe } from '../../base/badge-styles';
import { Button } from '../../base/Button';
import { Checkbox } from '../../input/choice/Checkbox';
import { Switch } from '../../input/choice/Switch';
import { selectRecipe } from '../../input/select/Select';
import { nativeSelectRecipe } from '../../input/select/NativeSelect';
import { textareaRecipe } from '../../input/text/Textarea';
import { otpFieldRecipe } from '../../input/text/OtpField';
import { cascaderRecipe } from '../../input/select/Cascader';
import { colorFieldRecipe } from '../../input/color/ColorField';
import { buttonRecipe } from '../../base/button-core';
import { cardRecipe } from '../../display/Card';
import { choiceRecipe } from '../../input/choice/choice-styles';
import { ratingRecipe } from '../../input/choice/Rating';
import { toggleGroupRecipe } from '../../input/choice/ToggleGroup';
import { sliderRecipe } from '../../input/choice/Slider';
import { listboxRecipe } from '../../input/select/Listbox';
import { colorPickerRecipe } from '../../input/color/ColorPicker';
import { gradientFieldRecipe } from '../../input/color/GradientField';
import { fileDropRecipe } from '../../input/media/FileDrop';
import { signaturePadRecipe } from '../../input/media/SignaturePad';
import { imageCropperRecipe } from '../../input/media/ImageCropper';
import { imageRegionsRecipe } from '../../input/media/ImageRegions';
import { controlGroupRecipe } from '../../input/ControlGroup';
import { curveFieldRecipe } from '../../input/CurveField';
import { conditionBuilderRecipe } from '../../input/ConditionBuilder';
import { trackTimelineRecipe } from '../../input/TrackTimeline';
import { popoverRecipe } from '../../overlay/Popover';
import { popconfirmRecipe } from '../../overlay/Popconfirm';
import { ErrorBoundary, errorBoundaryRecipe } from '../../feedback/ErrorBoundary';
import { quantityRecipe } from '../../input/text/Quantity';
import { themeSwitcherRecipe } from '../../patterns/ThemeSwitcher';
import { themeCustomizerRecipe } from '../../theme-customize/ThemeCustomizer';
import { tooltipRecipe } from '../../overlay/Tooltip';
import { hoverCardRecipe } from '../../overlay/HoverCard';
import { commandPaletteRecipe } from '../../overlay/CommandPalette';
import { lightboxRecipe } from '../../overlay/Lightbox';
import { breadcrumbsRecipe } from '../../navigation/Breadcrumbs';
import { paginationRecipe } from '../../navigation/Pagination';
import { paginationBarRecipe } from '../../navigation/PaginationBar';
import { pageJumpRecipe } from '../../navigation/PageJump';
import { pagerRecipe } from '../../navigation/Pager';
import { pageSizeSelectRecipe } from '../../navigation/PageSizeSelect';
import { skipLinkRecipe } from '../../navigation/SkipLink';
import { tableOfContentsRecipe } from '../../navigation/TableOfContents';
import { stepsRecipe } from '../../navigation/Steps';
import { navBarRecipe } from '../../navigation/NavBar';
import { valueChangeRecipe } from '../../display/data/ValueChange';
import { figureRecipe } from '../../display/media/Figure';
import { embedRecipe } from '../../display/media/Embed';
import { collapseRecipe } from '../../display/disclosure/Collapse';
import { accordionRecipe } from '../../display/disclosure/Accordion';
import { ellipsisRecipe } from '../../display/disclosure/Ellipsis';
import { animatedNumberRecipe } from '../../display/data/AnimatedNumber';
import { descriptionsRecipe } from '../../display/data/Descriptions';
import { proportionBarRecipe } from '../../display/data/ProportionBar';
import { gaugeRecipe } from '../../display/data/Gauge';
import { sparklineRecipe } from '../../display/data/Sparkline';
import { fieldCompareRecipe } from '../../display/data/FieldCompare';
import { jsonViewerRecipe } from '../../display/data/JsonViewer';
import { checklistRecipe } from '../../display/list/Checklist';
import { itemListRecipe } from '../../display/list/ItemList';
import { infiniteListStatusRecipe } from '../../display/list/InfiniteListStatus';
import { sortableRecipe } from '../../display/list/Sortable';
import { virtualListRecipe } from '../../display/list/VirtualList';
import { treeRecipe } from '../../display/list/Tree';
import { qrCodeRecipe } from '../../display/media/QRCode';
import { carouselRecipe } from '../../display/media/Carousel';
import { imageRecipe } from '../../display/media/Image';
import { videoRecipe } from '../../display/media/Video';
import { marqueeRecipe } from '../../display/Marquee';
import { selectionBarRecipe } from '../../table/SelectionBar';
import { columnSettingsRecipe } from '../../table/ColumnSettings';
import { columnHeaderActionsRecipe } from '../../table/ColumnHeaderActions';
import { fieldRecipe, labelRecipe } from '../../form/Field';
import { formErrorSummaryRecipe } from '../../form/FormErrorSummary';
import { formSectionRecipe } from '../../form/FormSection';
import { propertyGridRecipe } from '../../form/PropertyGrid';
import { schemaFormRecipe } from '../../form/SchemaForm';
import { schemaViewRecipe } from '../../form/SchemaView';
import { pickerRecipe } from '../../date/picker-popover';
import { dateSegmentGroupRecipe } from '../../date/DateSegmentGroup';
import { calendarBoardRecipe } from '../../date/CalendarBoard';
import { bannerRecipe } from '../../feedback/Banner';
import { loadingBarRecipe } from '../../feedback/LoadingBar';
import { loadingOverlayRecipe } from '../../feedback/LoadingOverlay';
import { skeletonRecipe } from '../../feedback/Skeleton';
import { skeletonTextRecipe } from '../../feedback/SkeletonText';
import { scrollAreaRecipe } from '../../layout/ScrollArea';
import { splitterRecipe } from '../../layout/Splitter';
import { affixRecipe } from '../../layout/Affix';
import { asideLayoutRecipe } from '../../layout/AsideLayout';
import { floatButtonRecipe } from '../../layout/FloatButton';
import { resizeHandleRecipe } from '../../layout/ResizeHandle';
import { actionBarRecipe } from '../../patterns/ActionBar';
import { authLayoutRecipe } from '../../patterns/AuthLayout';
import { pageHeaderRecipe } from '../../patterns/PageHeader';
import { stepsFormRecipe } from '../../patterns/StepsForm';
import { queryTableRecipe } from '../../patterns/QueryTable';
import { kanbanBoardRecipe } from '../../patterns/KanbanBoard';
import { dataImportRecipe } from '../../patterns/DataImport';
import { commentComposerRecipe, commentThreadRecipe } from '../../patterns/CommentThread';
import { slideCaptchaRecipe } from '../../patterns/SlideCaptcha';
import { workbenchRecipe } from '../../patterns/Workbench';
import { chartRecipe } from '../../charts/plot';
import { donutChartRecipe } from '../../charts/DonutChart';
import { radarChartRecipe } from '../../charts/RadarChart';
import { chordChartRecipe } from '../../charts/ChordChart';
import { sankeyChartRecipe } from '../../charts/SankeyChart';
import { treemapChartRecipe } from '../../charts/TreemapChart';
import { funnelChartRecipe } from '../../charts/FunnelChart';
import { timelineChartRecipe } from '../../charts/TimelineChart';
import { graphChartRecipe } from '../../charts/GraphChart';
import { mapChartRecipe } from '../../charts/MapChart';
import { heatmapChartRecipe } from '../../charts/HeatmapChart';
import { calendarHeatmapRecipe } from '../../charts/CalendarHeatmap';
import { boxPlotChartRecipe } from '../../charts/BoxPlotChart';
import { sunburstChartRecipe } from '../../charts/SunburstChart';
import { xyChartRecipe } from '../../charts/XYChart';
import { scatterChartRecipe } from '../../charts/ScatterChart';
import { waterfallChartRecipe } from '../../charts/WaterfallChart';
import { diagramControlsRecipe } from '../../diagram/DiagramControls';
import { diagramLanesRecipe } from '../../diagram/DiagramLanes';
import { diagramMinimapRecipe } from '../../diagram/DiagramMinimap';
import { diagramNodeRecipe } from '../../diagram/DiagramNode';
import { diagramPortNodeRecipe } from '../../diagram/DiagramPortNode';
import { diagramRecipe } from '../../diagram/Diagram';
import { threeCanvasRecipe } from '../../three/core/ThreeCanvas';
import { effectSurfaceRecipe } from '../../three/core/EffectSurface';
import { confettiRecipe } from '../../three/effects/Confetti';
import { globeRecipe } from '../../three/globe/Globe';
import { modelViewerRecipe } from '../../three/model/ModelViewer';
import { codeGroupRecipe } from '../../docs-kit/CodeGroup';
import { codePreviewRecipe } from '../../docs-kit/CodePreview';
import { colorSwatchRecipe } from '../../docs-kit/ColorSwatch';
import { docArticleRecipe } from '../../docs-kit/DocArticle';
import { propsTableRecipe } from '../../docs-kit/PropsTable';
import { textTableRecipe } from '../../docs-kit/TextTable';
import { watermarkRecipe } from '../../display/media/Watermark';
import { peoplePickerPanelRecipe } from '../../input/people/PeoplePickerPanel';
import { inputRecipe } from '../../input/control';
import { dataTableRecipe } from '../../table/table-styles';
import { dialogRecipe } from '../../overlay/Dialog';
import { drawerRecipe } from '../../overlay/Drawer';
import { emptyRecipe } from '../../feedback/Empty';
import { codeRecipe } from '../../base/Code';
import { abbrRecipe } from '../../base/Abbr';
import { blockquoteRecipe } from '../../base/Blockquote';
import { buttonGroupRecipe } from '../../base/ButtonGroup';
import { kbdRecipe } from '../../base/Kbd';
import { zoomControlsRecipe } from '../../navigation/ZoomControls';
import { dragHandleRecipe } from '../../base/DragHandle';
import { markRecipe } from '../../base/Mark';
import { spinnerRecipe } from '../../base/Spinner';
import { avatarGroupRecipe } from '../../display/media/AvatarGroup';
import { listPopoverRecipe } from '../../input/select/ListPopover';
import { selectedTagsRecipe } from '../../input/select/SelectedTags';
import { characterCountRecipe } from '../../input/text/CharacterCount';
import { mentionsRecipe } from '../../input/text/Mentions';
import { numberRangeFieldRecipe } from '../../input/text/NumberRangeField';
import { inlineEditRecipe } from '../../input/text/InlineEdit';
import { columnTableRecipe } from '../../table/ColumnTable';
import { pivotTableRecipe } from '../../table/PivotTable';
import { iconRecipe } from '../../base/Icon';
import { statusDotRecipe } from '../../base/StatusDot';
import { indicatorRecipe } from '../../base/Indicator';
import { linkRecipe } from '../../base/Link';
import { progressRecipe } from '../../feedback/Progress';
import { resultRecipe } from '../../feedback/Result';
import { tableRecipe } from '../../table/Table';
import { tabListRecipe, tabsRecipe } from '../../navigation/Tabs';
import { toolbarRecipe } from '../../navigation/Toolbar';
import type { ComponentName } from '../components';
import { Tab, TabList, Tabs } from '../../navigation/Tabs';
import { mount, styleOf } from '../../utils/.test/mount';
import { Provider } from '../Provider';
import { statRecipe } from '../../display/data/Stat';
import { timelineRecipe } from '../../display/list/Timeline';
import { codeBlockRecipe } from '../../base/CodeBlock';
import { tourRecipe } from '../../overlay/Tour';
import { userButtonRecipe } from '../../display/UserButton';
import { menuRecipe } from '../../overlay/Menu';
import { navListRecipe } from '../../navigation/NavList';
import { toasterRecipe } from '../../feedback/Toast';
import { appShellBrandRecipe, appShellRecipe } from '../../patterns/AppShell';
import { transferRecipe } from '../../input/select/Transfer';
import { filterBarRecipe } from '../../patterns/FilterBar';
import { uploadRecipe } from '../../input/media/Upload';
import {
  notificationCenterRecipe,
  notificationListRecipe,
} from '../../patterns/NotificationCenter';
import { countdownRecipe } from '../../date/Countdown';
import { calendarRecipe } from '../../date/CalendarView';

describe('components', () => {
  it('登记表的每个组件都有同名的配方', () => {
    // satisfies：登记了却没有配方、有配方却没登记，类型检查都会报
    const recipes = {
      Button: buttonRecipe,
      Badge: badgeRecipe,
      Alert: alertRecipe,
      Tabs: tabsRecipe,
      TabList: tabListRecipe,
      Link: linkRecipe,
      Icon: iconRecipe,
      Code: codeRecipe,
      Abbr: abbrRecipe,
      Blockquote: blockquoteRecipe,
      ButtonGroup: buttonGroupRecipe,
      Kbd: kbdRecipe,
      ZoomControls: zoomControlsRecipe,
      DragHandle: dragHandleRecipe,
      Mark: markRecipe,
      Spinner: spinnerRecipe,
      AvatarGroup: avatarGroupRecipe,
      ListPopover: listPopoverRecipe,
      SelectedTags: selectedTagsRecipe,
      CharacterCount: characterCountRecipe,
      Mentions: mentionsRecipe,
      NumberRangeField: numberRangeFieldRecipe,
      InlineEdit: inlineEditRecipe,
      ColumnTable: columnTableRecipe,
      PivotTable: pivotTableRecipe,
      StatusDot: statusDotRecipe,
      Indicator: indicatorRecipe,
      Avatar: avatarRecipe,
      Calendar: calendarRecipe,
      Card: cardRecipe,
      CodeBlock: codeBlockRecipe,
      Countdown: countdownRecipe,
      Progress: progressRecipe,
      Empty: emptyRecipe,
      Result: resultRecipe,
      Dialog: dialogRecipe,
      Drawer: drawerRecipe,
      Input: inputRecipe,
      Choice: choiceRecipe,
      Select: selectRecipe,
      NativeSelect: nativeSelectRecipe,
      Textarea: textareaRecipe,
      OtpField: otpFieldRecipe,
      Cascader: cascaderRecipe,
      ColorField: colorFieldRecipe,
      Rating: ratingRecipe,
      ToggleGroup: toggleGroupRecipe,
      Slider: sliderRecipe,
      Listbox: listboxRecipe,
      ColorPicker: colorPickerRecipe,
      GradientField: gradientFieldRecipe,
      FileDrop: fileDropRecipe,
      SignaturePad: signaturePadRecipe,
      ImageCropper: imageCropperRecipe,
      ImageRegions: imageRegionsRecipe,
      ControlGroup: controlGroupRecipe,
      CurveField: curveFieldRecipe,
      ConditionBuilder: conditionBuilderRecipe,
      TrackTimeline: trackTimelineRecipe,
      Popover: popoverRecipe,
      Popconfirm: popconfirmRecipe,
      ErrorBoundary: errorBoundaryRecipe,
      Quantity: quantityRecipe,
      ThemeSwitcher: themeSwitcherRecipe,
      ThemeCustomizer: themeCustomizerRecipe,
      Tooltip: tooltipRecipe,
      HoverCard: hoverCardRecipe,
      CommandPalette: commandPaletteRecipe,
      Lightbox: lightboxRecipe,
      Breadcrumbs: breadcrumbsRecipe,
      Pagination: paginationRecipe,
      PaginationBar: paginationBarRecipe,
      PageJump: pageJumpRecipe,
      Pager: pagerRecipe,
      PageSizeSelect: pageSizeSelectRecipe,
      SkipLink: skipLinkRecipe,
      TableOfContents: tableOfContentsRecipe,
      Steps: stepsRecipe,
      NavBar: navBarRecipe,
      ValueChange: valueChangeRecipe,
      Figure: figureRecipe,
      Embed: embedRecipe,
      Collapse: collapseRecipe,
      Accordion: accordionRecipe,
      Ellipsis: ellipsisRecipe,
      AnimatedNumber: animatedNumberRecipe,
      Descriptions: descriptionsRecipe,
      ProportionBar: proportionBarRecipe,
      Gauge: gaugeRecipe,
      Sparkline: sparklineRecipe,
      FieldCompare: fieldCompareRecipe,
      JsonViewer: jsonViewerRecipe,
      Checklist: checklistRecipe,
      ItemList: itemListRecipe,
      InfiniteListStatus: infiniteListStatusRecipe,
      Sortable: sortableRecipe,
      VirtualList: virtualListRecipe,
      Tree: treeRecipe,
      QRCode: qrCodeRecipe,
      Carousel: carouselRecipe,
      Image: imageRecipe,
      Video: videoRecipe,
      Marquee: marqueeRecipe,
      SelectionBar: selectionBarRecipe,
      ColumnSettings: columnSettingsRecipe,
      ColumnHeaderActions: columnHeaderActionsRecipe,
      Field: fieldRecipe,
      Label: labelRecipe,
      FormErrorSummary: formErrorSummaryRecipe,
      FormSection: formSectionRecipe,
      PropertyGrid: propertyGridRecipe,
      SchemaForm: schemaFormRecipe,
      SchemaView: schemaViewRecipe,
      DatePicker: pickerRecipe,
      DateSegmentGroup: dateSegmentGroupRecipe,
      CalendarBoard: calendarBoardRecipe,
      Banner: bannerRecipe,
      LoadingBar: loadingBarRecipe,
      LoadingOverlay: loadingOverlayRecipe,
      Skeleton: skeletonRecipe,
      SkeletonText: skeletonTextRecipe,
      ScrollArea: scrollAreaRecipe,
      Splitter: splitterRecipe,
      Affix: affixRecipe,
      AsideLayout: asideLayoutRecipe,
      FloatButton: floatButtonRecipe,
      ResizeHandle: resizeHandleRecipe,
      ActionBar: actionBarRecipe,
      AuthLayout: authLayoutRecipe,
      PageHeader: pageHeaderRecipe,
      StepsForm: stepsFormRecipe,
      QueryTable: queryTableRecipe,
      KanbanBoard: kanbanBoardRecipe,
      DataImport: dataImportRecipe,
      CommentThread: commentThreadRecipe,
      CommentComposer: commentComposerRecipe,
      SlideCaptcha: slideCaptchaRecipe,
      Workbench: workbenchRecipe,
      Chart: chartRecipe,
      DonutChart: donutChartRecipe,
      RadarChart: radarChartRecipe,
      ChordChart: chordChartRecipe,
      SankeyChart: sankeyChartRecipe,
      TreemapChart: treemapChartRecipe,
      FunnelChart: funnelChartRecipe,
      TimelineChart: timelineChartRecipe,
      GraphChart: graphChartRecipe,
      MapChart: mapChartRecipe,
      HeatmapChart: heatmapChartRecipe,
      CalendarHeatmap: calendarHeatmapRecipe,
      BoxPlotChart: boxPlotChartRecipe,
      SunburstChart: sunburstChartRecipe,
      XYChart: xyChartRecipe,
      ScatterChart: scatterChartRecipe,
      WaterfallChart: waterfallChartRecipe,
      DiagramControls: diagramControlsRecipe,
      DiagramLanes: diagramLanesRecipe,
      DiagramMinimap: diagramMinimapRecipe,
      DiagramNode: diagramNodeRecipe,
      DiagramPortNode: diagramPortNodeRecipe,
      Diagram: diagramRecipe,
      ThreeCanvas: threeCanvasRecipe,
      EffectSurface: effectSurfaceRecipe,
      Confetti: confettiRecipe,
      Globe: globeRecipe,
      ModelViewer: modelViewerRecipe,
      CodeGroup: codeGroupRecipe,
      CodePreview: codePreviewRecipe,
      ColorSwatch: colorSwatchRecipe,
      DocArticle: docArticleRecipe,
      PropsTable: propsTableRecipe,
      TextTable: textTableRecipe,
      Watermark: watermarkRecipe,
      PeoplePickerPanel: peoplePickerPanelRecipe,
      DataTable: dataTableRecipe,
      Table: tableRecipe,
      Toolbar: toolbarRecipe,
      Stat: statRecipe,
      Timeline: timelineRecipe,
      Tour: tourRecipe,
      Menu: menuRecipe,
      NavList: navListRecipe,
      Toaster: toasterRecipe,
      AppShell: appShellRecipe,
      AppShellBrand: appShellBrandRecipe,
      Transfer: transferRecipe,
      FilterBar: filterBarRecipe,
      Upload: uploadRecipe,
      NotificationList: notificationListRecipe,
      NotificationCenter: notificationCenterRecipe,
      UserButton: userButtonRecipe,
    } satisfies Record<ComponentName, { readonly name: string | undefined }>;
    for (const [name, recipe] of Object.entries(recipes)) expect(recipe.name).toBe(name);
  });

  it('一个组件的默认值、追加的样式、档位的样式写在一处；内层 Provider 盖过外层', () => {
    const host = mount(() => (
      <Provider
        components={{
          Button: {
            defaults: { variant: 'outline' },
            styles: { root: { letterSpacing: '1px' } },
            variants: { variant: { outline: { root: { borderStyle: 'dashed' } } } },
          },
        }}
      >
        <Button>外层</Button>
        <Provider components={{ Button: { styles: { root: { letterSpacing: '3px' } } } }}>
          <Button>内层</Button>
        </Provider>
      </Provider>
    ));
    const [outer, inner] = host.querySelectorAll('button');
    expect(styleOf(outer!).get('&|letter-spacing')).toBe('1px');
    expect(styleOf(outer!).get('&|border-top-style')).toBe('dashed');
    expect(styleOf(inner!).get('&|letter-spacing')).toBe('3px');
    expect(styleOf(inner!).get('&|border-top-style')).toBe('dashed');
  });
});

describe('组件的主题定制', () => {
  it('Provider 的 components 里的 styles 追加在组件自己的样式之后；内层排在外层之后', () => {
    const host = mount(() => (
      <Provider
        components={{ Button: { styles: { root: { letterSpacing: '1px', fontStyle: 'italic' } } } }}
      >
        <Button>外层</Button>
        <Provider components={{ Button: { styles: { root: { letterSpacing: '3px' } } } }}>
          <Button>内层</Button>
        </Provider>
      </Provider>
    ));
    const [outer, inner] = host.querySelectorAll('button');
    expect(styleOf(outer!).get('&|letter-spacing')).toBe('1px');
    expect(styleOf(inner!).get('&|letter-spacing')).toBe('3px');
    expect(styleOf(inner!).get('&|font-style')).toBe('italic');
  });

  it('新增的档位取值：扩展了档位接口后在 components 的 variants 里给样式', () => {
    // 使用方会扩展 ButtonVariants 接口；测试里不扩展（会漏到整个包的类型里），直接断言
    const variant = 'brand' as never;
    const host = mount(() => (
      <Provider
        components={{
          Button: {
            variants: { variant: { brand: { root: { color: 'rgb(1, 2, 3)' } } } } as never,
          },
        }}
      >
        <Button variant={variant}>品牌</Button>
      </Provider>
    ));
    expect(styleOf(host.querySelector('button')!).get('&|color')).toBe('rgb(1, 2, 3)');
  });

  it('状态档位也能定制：Choice 的 kind 只改一种控件，checked 改勾选后的样子，都排在组件自己的后面', () => {
    const host = mount(() => (
      <Provider
        components={{
          Choice: {
            variants: {
              kind: { checkbox: { input: { width: '2em' } } },
              checked: { true: { input: { backgroundColor: 'rgb(1, 2, 3)' } } },
            },
          },
        }}
      >
        <Checkbox _checked>方框</Checkbox>
        <Switch _checked>开关</Switch>
      </Provider>
    ));
    const [box, track] = host.querySelectorAll('input');
    expect(styleOf(box!).get('&|width')).toBe('2em');
    expect(styleOf(track!).get('&|width')).toBe('2.25em');
    expect(styleOf(box!).get('&|background-color')).toBe('rgb(1, 2, 3)');
    expect(styleOf(track!).get('&|background-color')).toBe('rgb(1, 2, 3)');
  });

  it('档位与 Provider 的 components 变了，样式跟着变（配方按实例记住上一次的结果）', async () => {
    const variant = ref<'solid' | 'link'>('solid');
    const spacing = ref('1px');
    const host = mount(() => (
      <Provider components={{ Button: { styles: { root: { letterSpacing: spacing.value } } } }}>
        <Button variant={variant.value}>按钮</Button>
      </Provider>
    ));
    const button = host.querySelector('button')!;
    const solid = button.className;
    variant.value = 'link';
    await nextTick();
    expect(button.className).not.toBe(solid);
    expect(styleOf(button).get('&|letter-spacing')).toBe('1px');
    variant.value = 'solid';
    await nextTick();
    expect(button.className).toBe(solid);
    spacing.value = '3px';
    await nextTick();
    expect(styleOf(button).get('&|letter-spacing')).toBe('3px');
  });

  it('组件里嵌的按钮跟着父组件的部件：按 propsXxx 同名的部件改，排在按钮自己的样式之后', async () => {
    const Broken = () => {
      throw new Error('坏了');
    };
    const host = mount(() => (
      <Provider
        components={{
          Button: { styles: { root: { letterSpacing: '1px' } } },
          ErrorBoundary: { styles: { retry: { letterSpacing: '3px', fontStyle: 'italic' } } },
        }}
      >
        <Button>别处的按钮</Button>
        <ErrorBoundary onError={() => {}}>
          <Broken />
        </ErrorBoundary>
      </Provider>
    ));
    // 接住错误以后重新渲染才换上出错提示
    await nextTick();
    const [plain, retry] = host.querySelectorAll('button');
    expect(styleOf(plain!).get('&|letter-spacing')).toBe('1px');
    expect(styleOf(plain!).get('&|font-style')).toBeUndefined();
    expect(styleOf(retry!).get('&|letter-spacing')).toBe('3px');
    expect(styleOf(retry!).get('&|font-style')).toBe('italic');
  });

  it('部件带 data-scope / data-part', () => {
    const host = mount(() => (
      <>
        <Button icon={Plus} loading>
          按钮
        </Button>
        <Badge dot>标记</Badge>
        <Tabs _value="a">
          <TabList aria-label="标签">
            <Tab value="a" onClose={() => {}}>
              A
            </Tab>
          </TabList>
        </Tabs>
      </>
    ));
    expect(host.querySelector('button[data-scope="button"][data-part="root"]')).not.toBeNull();
    // 按钮的每个内部节点都是部件：内容层、图标、加载指示（主题定制按部件改得到）
    expect(host.querySelector('button [data-scope="button"][data-part="content"]')).not.toBeNull();
    expect(host.querySelector('button svg[data-scope="button"][data-part="icon"]')).not.toBeNull();
    expect(host.querySelector('button [data-scope="button"][data-part="spinner"]')).not.toBeNull();
    expect(host.querySelector('[data-scope="badge"][data-part="root"]')).not.toBeNull();
    expect(host.querySelector('[data-scope="badge"][data-part="dot"]')).not.toBeNull();
    expect(host.querySelector('[role="tab"][data-scope="tabs"][data-part="root"]')).not.toBeNull();
    expect(host.querySelector('[data-scope="tabs"][data-part="close"]')).not.toBeNull();
  });

  it('data-scope 是组件名的连字符小写：连着的大写算一个词', () => {
    const scope = (name: string) => partAttrs({ name }, 'root')['data-scope'];
    expect(scope('DatePicker')).toBe('date-picker');
    expect(scope('XYChart')).toBe('xy-chart');
    expect(scope('QRCode')).toBe('qr-code');
    expect(scope('Button')).toBe('button');
  });
});
