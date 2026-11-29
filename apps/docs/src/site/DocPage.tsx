/**
 * 文档页的骨架：标题、简介、导入语句，后面是各个示例与 API。组件页与指南页都用它。
 * 宽屏上不只占中间一窄条：
 *   - wide：内容区放宽到 96rem，示例（Examples）在宽屏时分两列（组件页）；
 *   - columns：同样放宽，正文的各节（DocSection）排成两栏（指南页）；宽的节写 wide 跨两栏，引言给 lead。
 * 两者都不给时是适合阅读的一栏（48rem）。
 *
 *   export const meta = { title: 'Button 按钮', description: '触发一个操作', order: 1 };
 *   export default _component(() => () => (
 *     <DocPage meta={meta} imports="import { Button } from '@zerodep-dev/vue-tsx-pro-ui';">…</DocPage>
 *   ));
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { CodeBlock, Container } from '@zerodep-dev/vue-tsx-pro-ui';
import { DocArticle } from '@zerodep-dev/vue-tsx-pro-ui/docs-kit';
import type { VNodeChild } from 'vue';
import type { PageMeta } from './types';

/** DocPage 的属性 */
export interface DocPageProps {
  /** 页面的 meta：标题与简介 */
  meta: PageMeta;
  /** 导入语句：组件页给出从哪里导入 */
  imports?: string;
  /** 宽版面：组件页用，示例在宽屏时分两列 */
  wide?: boolean;
  /** 分栏：指南页用，各节在宽屏时排成两栏 */
  columns?: boolean;
  /** 简介下面、正文之前的引言（分栏时在两栏上面） */
  lead?: VNodeChild;
  children?: VNodeChild;
}

/** 文档页：标题、简介、导入语句与正文 */
export const DocPage = _component(
  ({ meta, imports, wide = false, columns = false, lead, children }: DocPageProps) =>
    () => (
      <Container size={wide || columns ? 'xxl' : 'md'} padding="none">
        <DocArticle
          title={meta.title}
          description={meta.description}
          columns={columns}
          lead={
            (imports || lead) && (
              <>
                {imports && <CodeBlock code={imports} lang="ts" />}
                {lead}
              </>
            )
          }
        >
          {children}
        </DocArticle>
      </Container>
    ),
);
