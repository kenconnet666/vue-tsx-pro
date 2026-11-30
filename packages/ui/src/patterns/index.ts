/**
 * 页面组合（子路径 `@zerodep-dev/vue-tsx-pro-ui/patterns`）：用核心组件拼好的页面级部件，后台应用直接拿来搭页面：
 * 应用外壳 AppShell、查询表格 QueryTable、分步表单 StepsForm、数据导入 DataImport、吸底操作栏 ActionBar、筛选条 FilterBar、通知中心 NotificationCenter、
 * * 留言 CommentThread、看板 KanbanBoard、时限标记 DeadlineBadge、主题切换 ThemeSwitcher、认证页版式 AuthLayout、拼图滑块验证 SlideCaptcha、命令式的表单对话框 useFormDialog、
 * IDE 式的工作台 Workbench。
 *
 *   import { AppShell, FilterBar } from '@zerodep-dev/vue-tsx-pro-ui/patterns';
 *
 * 它们只依赖主入口的组件与工具，不放在主入口：外观与交互更有主见（同 Ant Design 的 ProComponents），
 * 文案自带中英文（messages.ts），别的语言在 Lang.messages.patterns 里补。
 */
export {
  ActionBar,
  actionBarRecipe,
  type ActionBarOptions,
  type ActionBarPart,
  type ActionBarProps,
} from './ActionBar';
export {
  AppShell,
  AppShellBrand,
  appShellBrandRecipe,
  AppShellContext,
  appShellFullscreenOffset,
  appShellOffset,
  appShellRecipe,
  type AppShellBrandPart,
  type AppShellBrandProps,
  type AppShellOptions,
  type AppShellPart,
  type AppShellProps,
  type AppShellState,
} from './AppShell';
export {
  AuthLayout,
  authLayoutRecipe,
  type AuthLayoutPart,
  type AuthLayoutProps,
} from './AuthLayout';
export {
  CommentComposer,
  commentComposerRecipe,
  CommentThread,
  commentThreadRecipe,
  type CommentAttachment,
  type CommentAuthor,
  type CommentComposerPart,
  type CommentComposerProps,
  type CommentDraft,
  type CommentItem,
  type CommentThreadPart,
  type CommentThreadProps,
} from './CommentThread';
export {
  DataImport,
  dataImportRecipe,
  type DataImportPart,
  type DataImportProps,
  type ImportField,
} from './DataImport';
export { DeadlineBadge, type DeadlineBadgeProps } from './DeadlineBadge';
export {
  FilterBar,
  filterBarRecipe,
  type FilterBarManaged,
  type FilterBarOptions,
  type FilterBarPart,
  type FilterBarProps,
} from './FilterBar';
export { FormDialog, type FormDialogProps } from './FormDialog';
export {
  KanbanBoard,
  kanbanBoardRecipe,
  type KanbanBoardOptions,
  type KanbanBoardPart,
  type KanbanBoardProps,
  type KanbanCardState,
  type KanbanColumn,
} from './KanbanBoard';
export {
  NotificationCenter,
  notificationCenterRecipe,
  NotificationList,
  notificationListRecipe,
  type NotificationCenterPart,
  type NotificationCenterProps,
  type NotificationItem,
  type NotificationListOptions,
  type NotificationListPart,
  type NotificationListProps,
  type NotificationType,
} from './NotificationCenter';
export {
  PageHeader,
  pageHeaderRecipe,
  type PageHeaderOptions,
  type PageHeaderPart,
  type PageHeaderProps,
} from './PageHeader';
export {
  QueryTable,
  queryTableRecipe,
  type QueryTableManaged,
  type QueryTablePart,
  type QueryTableProps,
} from './QueryTable';
export {
  SlideCaptcha,
  slideCaptchaRecipe,
  type SlideCaptchaPart,
  type SlideCaptchaProps,
  type SlideChallenge,
  type SlideResult,
  type SlideStatus,
} from './SlideCaptcha';
export {
  StepsForm,
  stepsFormRecipe,
  type FormStep,
  type StepsFormPart,
  type StepsFormProps,
} from './StepsForm';
export {
  ThemeSwitcher,
  themeSwitcherRecipe,
  type ThemeSwitcherPart,
  type ThemeSwitcherProps,
} from './ThemeSwitcher';
export {
  defaultWorkbenchLayout,
  Workbench,
  WorkbenchContext,
  workbenchRecipe,
  type WorkbenchAnchor,
  type WorkbenchFloat,
  type WorkbenchLayout,
  type WorkbenchPart,
  type WorkbenchParts,
  type WorkbenchProps,
  type WorkbenchState,
  type WorkbenchWindow,
  type WorkbenchWindowPart,
} from './Workbench';
export {
  useFormDialog,
  type FormDialogField,
  type FormDialogOptions,
  type FormDialogValues,
} from './form-dialog';
export { patternsMessages, type PatternsMessages } from './messages';
