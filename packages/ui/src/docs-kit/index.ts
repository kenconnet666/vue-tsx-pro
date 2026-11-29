/**
 * 文档站组件（子路径 `@zerodep-dev/vue-tsx-pro-ui/docs-kit`）：给组件写文档的页面用，业务界面用不到，不放在主入口。
 *
 *   import { CodePreview, PropsTable } from '@zerodep-dev/vue-tsx-pro-ui/docs-kit';
 *
 * 文案自带中英文（messages.ts），别的语言在 Lang.messages.docsKit 里补。
 * 代码块 CodeBlock、标题锚点、页内目录 TableOfContents、翻页 Pager 在主入口：帮助中心、文章页也用得上。
 */
export {
  CodeGroup,
  codeGroupRecipe,
  type CodeGroupItem,
  type CodeGroupPart,
  type CodeGroupProps,
} from './CodeGroup';
export {
  CodePreview,
  codePreviewRecipe,
  type CodePreviewAligns,
  type CodePreviewOptions,
  type CodePreviewPart,
  type CodePreviewProps,
} from './CodePreview';
export {
  ColorSwatch,
  colorSwatchRecipe,
  type ColorSwatchPart,
  type ColorSwatchProps,
} from './ColorSwatch';
export {
  DocArticle,
  docArticleRecipe,
  DocRow,
  DocSection,
  type DocArticlePart,
  type DocArticleProps,
  type DocRowProps,
  type DocSectionProps,
} from './DocArticle';
export { GithubIcon } from './GithubIcon';
export {
  PropsTable,
  propsTableRecipe,
  type ApiProp,
  type ApiPropKinds,
  type ApiRoot,
  type ApiValue,
  type ComponentApi,
  type PropsTablePart,
  type PropsTableProps,
} from './PropsTable';
export { TextTable, textTableRecipe, type TextTablePart, type TextTableProps } from './TextTable';
export { docsKitMessages, type DocsKitMessages } from './messages';
