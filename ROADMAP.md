# 路线图

目标：把组件库做到成熟可用（1.0）。主会话在 master 上单线程推进，每完成一块就提交并在这里勾掉。

阶段 0–26（2026-10-22 到 2026-11-28：组件补齐、质量与发布、TS 全栈、移动端、流程中心……）已完成的记录与当时的取舍都在
[docs/history/roadmap-2026-10-11.md](docs/history/roadmap-2026-10-11.md)，改到相关代码时先去那里查“决定保留”的理由。这里只留规矩、仍有效的决定、
没做完的事与正在做的阶段。

## 规矩

- **小步快跑**：本地只跑与改动相关的检查，长命令放后台，等待时准备下一项；全量测试交给 CI 与打包产物；每次推送前看上一次 CI，红了先修。
- **提交**：本仓库在 master 上单线程推进，每完成一项提交并推送；整理与功能分开提交。`easy-query` 仓库按它自己的 CLAUDE.md（开分支、PR、CI 绿后合并，不推 tag）。
  `flow` 仓库只读，不改。不发布 npm、不推 tag（发布由用户按 RELEASE.md 手动做）。
- **遇到下面的情况，这一项停下，写进本节末尾的“待决”，转去做下一个不依赖它的项**：
  要加默认清单（下表第 4 条）以外的第三方依赖；要凭据、账号、发布；同一个 CI 失败修了两次仍不明原因；实库环境起不来；
  设计上出现下表没覆盖、又有多种合理方向的分歧。
- **组件库在普通 Vue 项目里照样能用**（用户 2026-10-28：现有使用方可以受影响，底线是这一条）：`-tsx`、`-ui` 不依赖 easy-query、Nitro、kit 与引擎，
  不要求 SSR、不要求 kit，新依赖都在新包里；`apps/host-demo` 与发布产物验证（`pnpm test:consumer`）守住这条路。
  公共 API 与行为可以为了更好而改，改了的写进发布说明（RELEASE.md 的步骤里列出），不必为兼容保留旧写法。
- **不写过程流水账**：结论进对应的文档（决定、特性页、HANDOFF 的坑），过程留在提交说明里。

## 已定的决定（用户 2026-10-28 确认）

| #   | 事项                       | 默认                                                                                                                                                 |
| --- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | 仓库的名字与定位           | 名字不改，README 写清"TS 全栈"的定位；源码条件 `@vue-tsx-pro/source` 不改名；已发布的包名不改                                                        |
| 2   | `flow`（Java）的去留       | 继续维护、本计划不碰它；新引擎的界面在本仓库按新引擎重做，不搬旧的 flow-ui；`spec/` 的用例复制进来，来源写在 README                                  |
| 3   | Nitro 版本                 | Nitro 3 beta，固定精确版本，只有服务端相关的包依赖它                                                                                                 |
| 4   | 允许新增的依赖             | `nitro`（含 h3）；easy-query 原有的 `mysql2`、`pg`、`hdb`；head 管理自己写最小实现，不引入 unhead；其余新依赖进“待决”                                |
| 5   | json-wire                  | 保持独立仓库，按发布的包依赖；遇到问题可以在它的仓库里适当维护（用户 2026-10-28）                                                                    |
| 6   | 设计器里写的服务端 TS 代码 | 只有受信任的管理员能写；代码在宿主进程里直接引用与执行，与宿主同等权限，不做沙箱（用户 2026-10-28）；文档写明这一点                                  |
| 7   | 迁移                       | 引擎自带建表（代码优先的 DDL + 一张版本表），ORM 先不加迁移这个公共概念，等第二个使用方                                                              |
| 8   | 全栈框架                   | 自己的薄层（Nitro + Vite + vue-router），先写在两个应用里，第三次重复才抽成 `packages/kit`（`@zerodep-dev/vue-tsx-pro-kit`）（用户 2026-10-28 已定） |

## 待决

- （2026-10-29）打成包、拿来就用的流程模块（命令与查询的 action、loader）：kit 的 action 与 loader 的辅助函数经主入口导入 vue，
  引擎这一层不能导入 vue。要么把 kit 的 `defineAction`、`defineLoaders` 拆到不带 vue 的子路径，要么模块放在应用里（现在的做法）。

（执行中遇到的停顿点记在这里：日期、项号、卡在哪、需要用户决定什么。）

## 工作方式

- **审核与整理随做随改**：碰到的代码先看它在整体里的位置。上层组件要用好基础设施与基础组件（ButtonBase、ListPopover、
  useHoverLayer、focusRingStyles、FormValue、NumericValue、hasContent、focusControl……）。同一个逻辑出现第三次就抽出来。
  死代码、过时文件、命名不一致顺手改，整理与功能改动分开提交。整个仓库的基础设施（编译器、脚本、CI、文档站构建、各应用的接线）一起维护，
  遇到问题直接改。
- **架构意识**：同一个问题在多处出现时修根因；改公共 API 时调用方、类型、测试、文档、COMPONENTS.md 一起改，不留半截。
- **文档站同步**：动到哪个组件就在用户的 Chrome（Claude in Chrome，宽屏优先）里看它的文档页：示例饱满、贴近真实场景，
  外观、交互与 API 的灵活性不够就一起改；示例里重复出现的写法抽成组件或工具。阶段 9 起每个组件都开着文档站（`pnpm -C apps/docs dev`）
  边做边看：动手前先截图现状、列出要改的外观与 API，做的过程中随时看效果，做完在文档页上逐项核对。
- **验证**：本地只跑与改动相关的检查与测试，放后台；全量测试、浏览器测试交给 CI。检查链用 `&&` 串起来，不用管道吞掉退出码。
  推送前看一眼上一次 CI。

## 分层

```
扩展（子路径：只依赖核心与基础设施，彼此不依赖，要依赖时在 layers 检查里显式登记）
  /patterns  /diagram  /charts  /three  /effects  /xlsx  /theme-customize  /docs-kit  /shiki  /vue-router
核心（主入口：按分类目录放，与文档站的分类一致；目录之间可以互相用，模块之间不能有环）
  base  layout  display  feedback  overlay  navigation  input  date  form  table
基础设施（不渲染界面）
  utils/（data、dom、motion、style、virtual、request）  config/（context、defaults、theme、lang、query-state）
```

核心不强行再分层，同 Ant Design、Mantine、Element Plus 的核心包（平铺），页面级与领域组件放扩展（同 ProComponents、
`@mantine/notifications` 这类扩展包）。`pnpm -C packages/ui check:layers` 检查四条规则：

1. 基础设施在运行时不导入组件（只导入类型可以：组件默认值、语言包的文案类型）
2. 核心不导入任何扩展
3. 扩展只依赖核心与基础设施，扩展之间的依赖要登记
4. 模块之间没有环

## 遗留待办（阶段 0–26 没做完的，细节在归档里）

- [ ] 发 1.0.0，之后按语义化版本：破坏性改动只进大版本（归档 §8.5）。用户 2026-11-29 定：全部包都发 1.0；
      代码、文档、RELEASE.md 已备好，流程引擎与 storage 的版本号已是 1.0.0，等用户确认后推送、`node scripts/release.mjs 1.0.0 --wait`
- [ ] 26.8 流程中心收尾：服务端部署文档、决定文档改写、两个仓库发版、下游通知
- [ ] 17.1.3、17.2.2 移动端组件写法的底子、小程序原生组件（移动端一线，阶段 27 不做）
- [ ] 21.4、21.5 原生应用的签名发布与原生体验（同上）
- [ ] 22.10 以后：IndexedDB 的索引与范围查询

## 阶段 27：系统打磨（2026-11-29 计划）

范围：**只做 ui 包与文档站**，以及它们依赖的底层（tsx 包的编译器、运行时、样式引擎，仓库脚本）。
为了更好可以改行为、样式与 API，改了写进 RELEASE.md，不留旧写法。mobile、mini、flow、kit、storage 与 easy-query 不在本阶段。

做法：先定标准、整理结构，再逐族逐个组件打磨，每族完成后给用户看一次再往下。进度看达标矩阵（`node scripts/structure/matrix.mjs --report`）。

### 27.0 完成标准

COMPONENTS.md §8 扩成下面这张表。能用脚本判定的进 `scripts/structure/matrix.mjs`（出现新缺项时 check 报错），要人看的项在
`scripts/structure/polish.json` 记一笔（组件、日期、看过的项、遗留），矩阵的报告里一起列出。

| 项       | 内容                                                                                | 判定                                         |
| -------- | ----------------------------------------------------------------------------------- | -------------------------------------------- |
| api      | 命名、默认值、事件与同类组件一致（§1）；受控、只传值、不传三种用法都对              | 人看；单元测试                               |
| parts    | 每个内部节点有 `propsXxx` 与 `data-part`；组件自己算的属性从部件类型里去掉          | 部件审计、managed-keys（基线清零）           |
| states   | 默认、悬停、键盘焦点、按下、不可用、选中、加载、出错齐全，同类组件一致              | `pnpm -C apps/docs states-audit` + 人看      |
| a11y     | 角色与名称、键盘一节、读屏念什么、axe 无违规                                        | 矩阵（键盘一节、浏览器测试）、文档站通用测试 |
| variants | 亮暗、从右到左、高对比、手机宽度、紧凑都正常                                        | `docs:shot` 的变体 + 人看                    |
| perf     | 列表类一万条不卡，重渲染只动变了的部分                                              | 人看；有虚拟化的看滚动                       |
| docs     | 示例覆盖全部属性、贴近真实场景；页面按统一结构（简介 → 示例 → 定制 → 无障碍 → API） | `pnpm -C apps/docs coverage` + 人看          |
| tests    | 单元测试；有键盘逻辑的浏览器测试；泛型的类型测试                                    | 矩阵                                         |
| reuse    | 用好基础组件与基础设施：不手写裸 div + css（见下）                                  | 人看；打磨时顺手换掉                         |

**基础组件优先**（用户 2026-11-29）：文档站与组件库的上层组件都不手写裸的 div 标签加 css，用基础组件（Flex、Grid、Columns、
Container……）与基础设施（mergeAttrs、部件、工具）。不得不写时说明组件库缺东西：先把缺的补进组件库（带文档与测试），再用它。

**文档站的版式**（用户 2026-11-29）：宽屏不只占中间一窄条——组件页的示例分两列，**默认左列不短于右列**（空白留在右下，
`pnpm -C apps/docs review --columns-only` 量、`node scripts/docs/balance-columns.mjs --apply` 挪）；指南页用 `DocPage columns`
分两栏，成对的“说明 + 示例”用 `DocRow` 并排，宽的内容（长代码、大表格）写 `wide`；成组的概念写成表格，不挤在一段话里。

### 27.1 整理（打磨前做完，打磨时就不用再搬文件）

- [x] ui/src：`input`（46 个文件）、`display`（32 个）按组件族分子目录（input/text、choice、select、people、color、media；
      display/data、media、list、disclosure），qr 编码器跟 QRCode 放一起、虚拟滚动并进 utils/dom；对外的入口与子路径不变（2026-11-29）。
      area、maps、three、xlsx、code-editor、testing 不合并：每个目录就是一个子路径（分层约定），大多已满三个文件
- [ ] 大文件（DataTableView、Diagram、XYChart、GraphChart、MapChart、Menu……）只把真正独立的内部组件拆出去，一个文件仍把自己讲完整：
      随 27.3 各族打磨时逐个看（那时要通读这些文件）
- [x] 文档站源码目录：分类目录本来就与 ui 的顶层目录一致；侧栏要不要按组件族再分组归 27.2
- [x] 根目录文档：ROADMAP 只留往后的（已完成的在 `docs/history/`）、HANDOFF 重写、`.claude/reports` 清掉过期的

### 27.2 文档站整体

- [x] 组件总览页（`/components`：按分类、一句话说明、可筛选；缩略图没做，巡检的截图以后可以接上），每页统一结构的检查
      （`pnpm -C apps/docs check:pages`，进 CI）
- [ ] 快速开始、指南、主题定制几页理顺；示例工具、搜索按打磨中发现的问题改

### 27.3 逐族打磨

顺序：基础 → 输入 → 浮层 → 导航 → 展示 → 表格 → 表单 → 日期 → 反馈 → 布局 → 页面组合 → 图表 → 画布 → 3D 与文档工具。
每个组件：对照同类看 API → 浏览器里看文档页（亮暗、手机、从右到左，`check` / `emulate` / `drag`）→ 状态审计 → 改 → 补测试与示例 →
在 polish.json 记一笔 → 提交。tsx 底层碰到问题当场修。

- [x] 基础
- [x] 输入
- [x] 浮层
- [x] 导航
- [x] 展示
- [x] 表格
- [x] 表单
- [x] 日期
- [x] 反馈
- [x] 布局
- [x] 页面组合
- [x] 图表
- [x] 画布
- [x] 3D 与文档工具
      各族组件都接入配方与 components（记在 scripts/structure/polish.json）；文档站的全站两列巡检放在最后做

### 27.4 收口

- [x] managed-keys 基线清零（349 → 0）；达标矩阵的基线清零（内部积木标 `@internal` 不进入口，公开的补上测试）
- [x] COMPONENTS.md §8 换成 27.0 的标准（加上嵌套按钮的部件、`@internal` 与各项检查）；HANDOFF 的现状更新

### 27.5 公共样式、基础组件与可定制性（2026-11-29）

- [x] 共用样式预设（说明文字、附注、数值、面板外观、铺满的一层）；token 补上 zIndices、blurs、图表字号并用起来
- [x] 抽出基础组件 DragHandle、ZoomControls；Empty / Result 共用状态块样式；PageHeader 标题字号跟标题级别
- [x] 新组件：HeatmapChart、CalendarHeatmap、SunburstChart、HistogramChart、BoxPlotChart、InlineEdit
- [x] 没接入 components 的组件补齐；图表几何与交互参数开放；默认值文档比对进检查（`check:defaults`）
- [x] ComponentConfig 加状态档位（States）：Choice 的形状、勾选、出错进配方；Select 一族、NativeSelect、Textarea、
      OtpField、Cascader 弹出层、ColorField 各有配方
- [x] useSortable、usePanZoom、useOverflowItems 的容器接受组件实例（以前 ref 落在组件上时指针拖不动）
- [x] 组件里内嵌按钮的父级定制：57 处（实际 52 处，其余 5 处本来就接了部件）（日历翻页、对话框与 Popconfirm 的取消确定、Tour、DataImport、StepsForm……）
      都有 propsXxx，但没进父组件的配方，只能逐个实例或经 components.Button 全局改。给各配方加部件、默认层接 `s.xxx.sx`（用户 2026-11-29 定：全部做）
- [x] Quantity 组件；Lightbox 与 ImageCropper 的缩放按钮换成 ZoomControls（用户 2026-11-29 定：都做）
- [x] 部件属性的写法：统一用 propsXxx（用户 2026-11-29 定）。核对过，公开组件没有 slotProps、xxxProps 一类的写法；
      hook 返回的 itemProps / handleProps 是给使用方展开的辅助函数，不算部件属性

## 已知局限（有意的取舍，写在文档里）

- VirtualList 不支持从右到左时的横向滚动（scrollLeft 为负）
- Toolbar 里嵌套的 ToggleGroup 各有一个 Tab 位置，没有并入工具栏的方向键移动
- Pagination 的页码之间用 Tab 切换，没用漫游焦点（分页没有 ARIA 复合角色）
- 虚拟化的选项列表里分组标题只是视觉上的一行，组名经 aria-describedby 念出
- DataTable 只有开了单元格导航（`cellNavigation`，有可编辑的列时默认开）才是 grid 语义、方向键在格之间走；其余时候是 table 语义，Tab 只经过格里的控件
- 记在浏览器里的界面设置（`usePersistentState`：QueryTable 的列设置、主题偏好等）在 setup 里就读出来：服务端渲染的页面上，
  存过与默认不同的值时水合会对不上一处（Vue 照样接管，生产环境不修正那一处的 class）。换成挂载后再读会让不用服务端渲染的应用每次先闪一下默认值，没换
- `useMediaQuery` 在 setup 里就按当前窗口取值：服务端没有窗口，按不匹配渲染；窄屏、暗色偏好这类结果不同时水合对不上一处。版式尽量交给 CSS 媒体查询
