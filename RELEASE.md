# 发布

`node scripts/release.mjs <版本>` 打标签，CI 带 provenance 发布到 npm（下面“每次发布”）。
发布的四个包都在 npm 组织 `zerodep-dev` 下（和 query 的包同一个组织，npm 上没有 `@vue-tsx-pro` 这个范围），版本号一起走：

| 包                                | 内容                                                                                                                |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `@zerodep-dev/vue-tsx-pro-tsx`    | TSX 编译器（符文、组件边界）、运行时样式引擎、Vite 预设；`dist` 与 `types`                                          |
| `@zerodep-dev/vue-tsx-pro-ui`     | 组件库与各子路径（`/diagram`、`/charts`、`/patterns`、`/three`…），编译好的 JS；依赖 `@zerodep-dev/vue-tsx-pro-tsx` |
| `@zerodep-dev/vue-tsx-pro-mobile` | 移动端组件库（H5 为主）与子路径 `/area`，编译好的 JS；依赖 `@zerodep-dev/vue-tsx-pro-tsx`                           |
| `@zerodep-dev/vue-tsx-pro-mini`   | 小程序运行时、构建（`/build`）、测试工具（`/testing`）、命令 `vtp-mini` 与新项目模板（`template`）；`tsx` 是 peer   |

另外发布流程引擎的四个包，版本号独立（不跟上面四个走），`pnpm -r publish` 会跳过 npm 上已有的版本，改了哪个就单独升哪个的 `version`：

| 包                            | 内容                                                                           |
| ----------------------------- | ------------------------------------------------------------------------------ |
| `@zerodep-dev/flow-ts-model`  | 流程定义、校验、条件求值、路由与表单权限规则（引擎与界面共用）                 |
| `@zerodep-dev/flow-ts-engine` | 流程引擎（依赖 easy-query-ts，PGlite 是 peer）                                 |
| `@zerodep-dev/flow-ts-ui`     | 流程界面组件（依赖 `vue-tsx-pro-tsx`、`vue-tsx-pro-ui`，vue 等是 peer）        |
| `@zerodep-dev/flow-ts-studio` | 流程工程的编译（组件库的编译器）与类型检查（`/typecheck`，TS 7），在线工作室用 |

`ui`、`mobile`、`mini` 与 `flow-ts-ui` 对 `tsx`、`ui` 的依赖写成 `workspace:^`，`pnpm publish` 发布时换成实际版本号，所以必须用 pnpm 发布，不能用 `npm publish`。

## 下一版对使用方的变化

发版时 `release.mjs` 把下面的条目搬进 CHANGELOG.md（也是 GitHub Release 的说明）。组件库照样能在不做服务端渲染的普通 Vue 项目里用，下面是能察觉到的行为变化：

- **1.0**：全部包升到 1.0.0（`tsx`、`ui`、`mobile`、`mini`，流程引擎的四个包与 `storage` 也是 1.0.0）。从这一版起按语义化版本发布：
  公开入口里的名字与属性类型有破坏性改动时升主版本号。组件库的约定收尾：每个内部节点都是部件（`propsXxx` + `data-part`）、
  有外观的组件都能在 `createUi` / `Provider` 的 `components.X` 里按部件与档位定制、组件自己管的属性不在类型里（写了会报错）。
- **破坏性**：组件库内部的积木不再从入口导出（它们的 `XxxProps` 类型照常导出）：`DataTableView`、`DataTableRow`、`DataTableDetailRow`、
  `ColumnFilterButton`、`ColumnMenuButton`、`ColumnResizer`、`ListboxView`、`ListPopover`、`ModalCore`、`OverlayScrollbar`、`SegmentedField`、
  `XYChart`（`/charts`）。用 DataTable、Listbox / Select、Dialog / Drawer、ScrollArea / PageScrollbar、DateField、各图表代替。
- **破坏性**：组件的样式表不再导出，改成配方（`components.X.styles` / `variants` 定制）：`carouselStyles`、`cascaderStyles`、`collapseStyles`、
  `colorPickerStyles`、`curveFieldStyles`、`fieldStyles`、`floatButtonStyles`、`gradientFieldStyles`、`imageCropperStyles`、`imageStyles`、
  `infiniteListStatusStyles`、`jsonViewerStyles`、`navBarStyles`、`propertyGridStyles`、`qrCodeStyles`、`signaturePadStyles`、`skeletonStyles`、
  `sliderStyles`、`stepsStyles`、`switchStyles`，`/patterns` 的 `workbenchStyles`。勾选、单选、开关的状态（勾选、出错）是 `components.Choice` 的状态档位。
- **破坏性**：组件自己算的属性从对应 `propsXxx` 与主元素的类型里去掉了全部（上一版去掉了一部分）：按钮的 `disabled`、
  部件的 `id`、`aria-hidden`、`aria-labelledby`、`tabindex`，按项计算的部件属性（函数写法）的返回值同样去掉。以前写了会被悄悄盖掉，
  现在类型检查直接报出来，删掉即可。反过来，CheckboxGroup、RadioGroup、ToggleGroup、Listbox、Transfer 的 `aria-labelledby`、
  Checkbox 的 `name`、NumberField 的 `autocomplete` 现在以使用方写的为准（没写时照旧用 Field 的标签、组的名字、`off`）。
- **破坏性**：ImageCropper 的工具条是缩放滑块加 `ZoomControls`（缩小、比例、放大，点比例还原），`propsButton` 换成
  `propsZoomControls`；Lightbox 的缩小、比例、放大也换成 `ZoomControls`，`propsZoom` 改传 ZoomControls 的属性。与画布、地图、网络图的
  缩放按钮一致，`components.ZoomControls` 一起定制。
- **破坏性**：SchemaForm 的部件 `rowRemove` 改名 `removeRow`（和 `propsRemoveRow` 同名，列表与明细表共用）；按
  `[data-part="rowRemove"]` 或 `components.SchemaForm.styles.rowRemove` 写过样式的改名。
- 组件里嵌的按钮都有父组件的部件，部件名就是 `propsXxx` 的名字：日历的 `previous` / `next`、对话框与抽屉与 Popconfirm 的
  `cancel` / `confirm`、Tour 的 `skip` / `previous` / `next`、DataImport 与 StepsForm 的上一步、下一步、提交、JsonViewer 的
  `expandAll` / `collapseAll`、CommentThread 的 `reply` / `send`……共 52 处；`components.Dialog.styles.confirm` 这样统一改，
  排在按钮自己的样式之后。ErrorBoundary、TabList、ThemeSwitcher、ThemeCustomizer 为此有了自己的 `components` 登记。
- 新组件 `Quantity`（数量加减器：减号、数字、加号一行，默认从 1 起、只能是整数）；NumberField 加 `stepperPlacement="sides"`（按钮放两边、
  数字居中）。新组件还有 `HeatmapChart`、`CalendarHeatmap`、`SunburstChart`、`HistogramChart`、`BoxPlotChart`（`/charts`）与 `InlineEdit`、
  `DragHandle`、`ZoomControls`。
- 搜索框（`type="search"`）不再同时出现浏览器自己的清除按钮。

- **破坏性**：`Countdown` 的 `variant` 改名 `type`（`<Countdown type="blocks" />`），`components.Countdown` 里的默认值、按档位追加的样式同样改叫 `type`。`variant` 只表示外观（solid、outline……），而这里变的是结构（一串文字 / 一格一格的数字块），和 `ComboChart`、`TimelineChart` 的 `type` 一致。把 `variant="blocks"` 换成 `type="blocks"` 即可。
- `Checklist`：勾选按钮、正文、负责人、日期都是部件，能用 `propsToggle`、`propsBody`、`propsOwner`、`propsDate` 传属性、用 `components.Checklist.styles` 按部件改样式；完成、跳过、逾期写在 `data-status` 上（自定义样式写 `'[data-status="done"]'`）。勾选按钮、`Ellipsis` 的展开按钮、`Image` 的操作按钮和其他按钮一样有焦点环、不可用时的样子。
- `Cascader`：列里直接按字母跳到以它开头的项（反复按同一个字母轮换），和 `Listbox`、`Tree`、`Menu` 一样。
- 图表绘图区里的节点也能单独定制：直角坐标图（柱状、折线、面积、组合、瀑布、散点）有 `propsBar`、`propsLine`、`propsArea`、`propsDot`（柱和点可以写成函数，按系列、行给，比如突出最高的一根）、`propsGrid`、`propsTick`、`propsAxisTitle`、`propsBaseline`、`propsTargetLine`、`propsEventLine`、`propsBandFill`、`propsMarkDot`、`propsLabel`（可以按标注的种类给）、`propsCrosshairLine`、`propsCrosshairDot`、`propsHoverBand`、`propsSvg`、`propsZoom`；带提示框的图表有 `propsTooltip`、`propsTooltipContent`、`propsTooltipTitle`、`propsTooltipRow`、`propsTooltipLabel`、`propsTooltipValue`；所有图表有 `propsSwatch`（图例与提示框的色块）、`propsState`（空状态）。坐标、尺寸仍由图表计算。
- 其他图表自己的节点同样能定制，大多可以写成函数按项给（各自的 `XxxChartParts` 类型列出了全部）：`DonutChart` 的扇区、中间的文字；`ChordChart`、`SankeyChart` 的节点、流向、名字；`TreemapChart` 的分组、矩形、名字与数值；`FunnelChart` 的行、横条、转化率；`RadarChart` 的网格、轴、多边形、顶点；`GraphChart` 的分组框、连线（连同箭头、标签）、节点；`MapChart` 的区域、流向、地点、地名、颜色图例（`propsColorLegend`）；`TimelineChart` 的时间条、行、竖线。
- `TimelineChart` 竖线旁的文字原来和行名共用部件名 `label`，现在叫 `markerLabel`，竖线本身是 `markerLine`；`GraphChart` 的箭头有了部件名 `linkArrow`。按 `[data-part="label"]` 给竖线文字写过样式的，改成 `markerLabel`。
- 图表的小工具新增 `chartHit`（事件落在哪个数据元素上）、`chartPointerHit`（再加上指针坐标），自己画图表时做悬停、点击用。
- 组件的每个内部节点都是部件，都能用 `propsXxx` 传属性（和组件同名的样式键一样，名字就是 `data-part`）。这一版补齐了以前只能用样式改、不能传属性的节点，例如：`Splitter` 的 `propsTrack`、`propsLine`；`Tree` 的 `propsDropLine`、`propsSizer`；`Select`、`TreeSelect`、`PeoplePicker` 的 `propsPlaceholder`；`DatePicker` 的 `propsMain`、`propsFooter`；`ColorPicker` 的 `propsLabel`、`propsTools`、`propsSliders`、`propsFields`；`ImageRegions` 的 `propsHandle`、`propsAnchor`、`propsContent`、`propsOverlay`；`Diagram` 的连线（`propsEdgeHit`、`propsEdgeLine`、`propsEdgeArrow`、`propsEdges`、`propsEdgeEnd`、`propsPreview`）与 `propsOverlay`；`SchemaForm` 的 `propsRows`、`propsList`、`propsRow`、`propsTable`、`propsTabPanel`；`ThemeCustomizer` 的分组、设置项、选项里的色块与样字；`Workbench` 的各部件可以按工具窗口给（`WorkbenchWindowPart`），`TrackTimeline` 的可以按条给，`PageSizeSelect` 的 `propsOption` 可以按条数给。`DataTable` 的表头筛选面板经 `propsFilter` 传（`propsOption`、`propsPanel`、`propsFooter`、`propsClear`）。
- `CommentThread` 的留言时间原来和“已编辑”、附件大小共用部件名 `meta`，现在叫 `time`（`propsTime`）；按 `[data-part="meta"]` 给时间写过样式的，改成 `time`。`OtpField` 的分隔、`ThemeThumbnail` 的卡片、`ThemeCustomizer` 的分组补上了部件标记（`separator`、`card`、`group`）。
- 组件自己算的属性（`Gauge`、`Sparkline` 的 `d`、`viewBox`、柱的位置，按钮的 `disabled`、`aria-pressed` 等）从对应 `propsXxx` 的类型里去掉了：以前写了会被悄悄盖掉，现在类型检查直接报出来。

## 临时版

测试版在本地发，不靠 CI（同 stride-ts 原生模块的临时版）：提交、推送以后在库目录里跑 `node scripts/dev-release.mjs`，它把 HEAD 的四个包 pack 好挂到滚动的预发行版 `dev` 上，文件名带提交号（`zerodep-dev-vue-tsx-pro-ui-<版本>-<提交前十位>.tgz`，留最近 30 个提交的），`dev` 标签挪到这个提交，最后打印各包的下载地址；使用方（stride-ts 的 `node tools/vue-tsx-pro.ts dev`）调它、用 pnpm override 指过去。测试版不跑测试，CI 照常在推送时跑检查和测试。正式版是打 `v*` 标签（下面），release.yml 发 npm。

## 每次发布

只有一条线：每批改动在 master 上 CI 全部通过后就发一版，使用方一律用最新版；没有补丁分支，也不来回改版本号。

1. **写变化**：这一版对使用方能察觉的变化写进上面的“下一版对使用方的变化”（破坏性改动写清怎么改）。
2. **发版**：推送后直接 `node scripts/release.mjs <版本> --wait`。它先确认在 master、工作区干净、与 origin 一致，再等 HEAD 的 CI 里把关的任务
   全部通过（只报告的截图比对 `visual` 不等；有一个失败就停），
   再把四个包的 `version` 改成这个版本、把上面那一节搬进 [CHANGELOG.md](CHANGELOG.md)（原处清回“（暂无）”），提交 `chore(release): <版本>`，
   打标签 `v<版本>` 并推送。
3. **发布**由标签触发的 `.github/workflows/release.yml` 完成：核对版本号，`pnpm test:consumer`（`pnpm pack` 的包在仓库外的独立应用里安装、
   类型检查、构建、真实浏览器里运行），带 provenance 发布四个包（`-r` 按依赖顺序先发 `tsx`；各包的 `prepack` 重新构建），用 CHANGELOG
   这一节建 GitHub Release。令牌是 `release` 环境（只允许 master 分支与 `v*` 标签）的 secret `NPM_TOKEN`。
4. **之后**：npm 上新版本要经过几分钟校验才出现在版本列表里（这期间显示 `0.0.0-stage`）；能装了以后把 easy-query-ts 文档站升到这一版，
   两个文档站都到线上核对。

## 一次性准备（已做好）

1. npm 账号开启 2FA，建一个范围是 `@zerodep-dev`、勾选 Bypass 2FA 的 Granular Access Token：放进 GitHub 仓库 `release` 环境的
   secret `NPM_TOKEN`（CI 发布用），本机也放进用户级环境变量 `NPM_TOKEN`、`~/.npmrc` 写 `//registry.npmjs.org/:_authToken=${NPM_TOKEN}`（手动发布用）。
2. 组织 `zerodep-dev` 在 npm 上已建好，账号是它的 owner。

## 手动发布（CI 发布出问题时）

在打了标签的提交上（必须用 pnpm 发布，见开头）：

```bash
pnpm install --frozen-lockfile && pnpm build && pnpm test:consumer
pnpm -r --filter "./packages/tsx" --filter "./packages/ui" --filter "./packages/mobile" --filter "./packages/mini" publish --access public --no-git-checks
```

发布中途报 `409 Cannot publish over previously staged version` 说明上传已被接收，等一会儿，不要重发。

## 使用方怎样装

```bash
pnpm add @zerodep-dev/vue-tsx-pro-ui @zerodep-dev/vue-tsx-pro-tsx vue
```

`vite.config.ts` 用 `@zerodep-dev/vue-tsx-pro-tsx/vite` 的预设；`@zerodep-dev/vue-tsx-pro-ui` 的可选依赖（图表、3D、Excel、Shiki、拼音、zod、Pinia、vue-router）
按用到的子路径另装，列在 `packages/ui/package.json` 的 `peerDependencies` 里。组件库缺的能力，使用方的 TSX 文件由同一个预设编译，
直接写在自己的项目里即可，不必等组件库发版。

移动端：

```bash
npx @zerodep-dev/vue-tsx-pro-mini create my-app   # H5 加两端小程序的新项目
# 或在已有项目里
pnpm add @zerodep-dev/vue-tsx-pro-mobile @zerodep-dev/vue-tsx-pro-tsx vue @lucide/icons
pnpm add -D @zerodep-dev/vue-tsx-pro-mini
```

小程序工程由 `vtp-mini build` 按 `mini.config.ts` 出到 `dist/wx`、`dist/my`，见 `packages/mini/README.md`。
