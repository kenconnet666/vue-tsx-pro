/**
 * 文档页的骨架：一篇文章（DocArticle：标题、简介、正文）与里面的一节（DocSection：带锚点的标题、内容）。
 * 字号比界面文字大一号、行距宽松，间距以 em 计随之放大；页面的宽度由外面的 Container 决定。
 *
 *   <DocArticle title="快速开始" description="两分钟跑起来" columns>
 *     <DocSection id="install" title="安装">…</DocSection>
 *     <DocSection id="playground" title="演练场" wide>…</DocSection>
 *   </DocArticle>
 *
 * columns：正文用多栏布局（Columns）——每栏至少 30rem、最多两栏，宽屏上各节排成两栏、一节不拆开、先左栏后右栏，
 * 不再只占中间一窄条；宽的节（长代码、演练场、大表格）写 wide 跨两栏。节以外的引言放进 lead，在两栏上面。
 * 成对的两节（左边说明、右边它的示例）放进 DocRow：跨两栏的一行，里面两节并排，窄屏时上下排——
 * 交给多栏自动排，说明与示例会被分到不同的栏里。
 *
 * 部件：DocArticle 是 Root（article）、Header（Flex）、Title（H1）、Description（Paragraph）、Body（Columns 或 Flex）；
 * DocSection 是 Root（section）、Title（H2）。标题的 id 进 TableOfContents。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { H1, H2, type HeadingProps } from '../base/Heading';
import { useComponent } from '../config/components';
import { t } from '../config/theme/tokens';
import { Paragraph, type TextProps } from '../base/Text';
import { Columns, useColumnsBoundary, useColumnsItem, type ColumnsProps } from '../layout/Columns';
import { createFlex, Flex, type FlexProps } from '../layout/Flex';
import { Grid, type GridProps } from '../layout/Grid';
import { hasContent, mergeProps, type PartProps } from '../utils/props';

/** 未声明的属性落到 article 上 */
export interface DocArticleProps extends PartProps<'article', 'title'> {
  /** 标题 */
  title?: VNodeChild;
  /** 简介 */
  description?: VNodeChild;
  /** 简介下面、正文之前的内容：导入语句、引言之类（columns 时在两栏上面） */
  lead?: VNodeChild;
  /** 正文放得下时各节分两栏（见文件开头） */
  columns?: boolean;
  /** 头部（标题、简介、lead 外面那一层）的部件属性 */
  propsHeader?: Partial<FlexProps>;
  /** 标题的部件属性 */
  propsTitle?: Partial<HeadingProps>;
  /** 简介的部件属性 */
  propsDescription?: Partial<TextProps>;
  /** 正文（各节外面那一层：分栏时是 Columns，不分栏时是 Flex）的部件属性 */
  propsBody?: PartProps<'div'>;
  children?: VNodeChild;
}

/** 节与节之间、头部与正文之间的距离：比间距档位大，长文的段落感 */
const BLOCK_GAP = '3rem';

/**
 * 文档页骨架的配方（DocArticle、DocRow、DocSection 共用）：部件 article、description（简介）、body（不分栏时的正文）、
 * row（成对的两节）、section。各部件是 Flex、Paragraph、Grid 这些布局与文字组件：只给它们样式
 */
export const docArticleRecipe = css.recipe({
  name: 'DocArticle',
  parts: ['article', 'description', 'body', 'row', 'section'],
  base: {
    // 长文阅读：比界面文字（md，14px）大一点（15px）、行距宽松；跟着主题的字号缩放
    article: {
      gap: BLOCK_GAP,
      minWidth: 0,
      fontSize: `calc(${t.fontSizes.md} * 15 / 14)`,
      lineHeight: '_relaxed',
    },
    // 简介保持适合阅读的行宽，宽版面时也不拉满
    description: { maxWidth: '48rem', lineHeight: '_relaxed' },
    body: { gap: BLOCK_GAP, minWidth: 0 },
    row: { columnGap: BLOCK_GAP, rowGap: BLOCK_GAP },
    section: { minWidth: 0 },
  },
});

/** 文档页骨架的部件（createUi / Provider 的 components.DocArticle.styles 按它定制） */
export type DocArticlePart = (typeof docArticleRecipe.parts)[number];

/** 文章（article）与节（section）：竖排的 flex */
const Article = createFlex('article', 'DocArticleRoot');
const Section = createFlex('section', 'DocSectionRoot');

/** 文档页的骨架：标题、简介与正文 */
export const DocArticle = _component(
  ({
    title,
    description,
    lead,
    columns = false,
    propsHeader,
    propsTitle,
    propsDescription,
    propsBody,
    children,
    ...rest
  }: DocArticleProps) => {
    const ui = useComponent(docArticleRecipe, () => ({}));
    return () => {
      const s = ui().parts;
      return (
        <Article direction="column" {...mergeProps({ sx: s.article.sx }, rest)}>
          <Flex {...mergeProps<FlexProps>({ direction: 'column', gap: 'lg' }, propsHeader)}>
            <H1 {...propsTitle}>{title}</H1>
            {hasContent(description) && (
              <Paragraph
                {...mergeProps<TextProps>(
                  { size: 'lg', tone: 'muted', sx: s.description.sx },
                  propsDescription,
                )}
              >
                {description}
              </Paragraph>
            )}
            {lead}
          </Flex>
          {columns ? (
            <Columns
              {...mergeProps<ColumnsProps>(
                { minColumnWidth: '30rem', maxColumns: 2, gap: BLOCK_GAP },
                propsBody,
              )}
            >
              {children}
            </Columns>
          ) : (
            <Flex {...mergeProps<FlexProps>({ direction: 'column', sx: s.body.sx }, propsBody)}>
              {children}
            </Flex>
          )}
        </Article>
      );
    };
  },
);

/** 未声明的属性落到外层 div 上（Grid） */
export type DocRowProps = Partial<GridProps>;

/**
 * 成对的两节（说明与它的示例）：在分栏的文章里跨两栏、里面并排（每节至少 30rem，窄时上下排），
 * 里面的节不再当成多栏的项
 */
export const DocRow = _component(({ children, ...rest }: DocRowProps) => {
  const item = useColumnsItem();
  useColumnsBoundary();
  const ui = useComponent(docArticleRecipe, () => ({}));
  return () => (
    <Grid
      {...mergeProps<GridProps>(
        { minItemWidth: '30rem', align: 'start', sx: [ui().parts.row.sx, item('all')] },
        rest,
      )}
    >
      {children}
    </Grid>
  );
});

/** 未声明的属性落到 section 上 */
export interface DocSectionProps extends PartProps<'section', 'id' | 'title'> {
  /** 标题的 id：锚点，也进本页目录 */
  id: string;
  /** 标题 */
  title?: VNodeChild;
  /** 分栏的文章里跨两栏（长代码、演练场、大表格） */
  wide?: boolean;
  /** 标题的部件属性 */
  propsTitle?: Partial<HeadingProps>;
  children?: VNodeChild;
}

/** 文档页的一节：带锚点的标题与内容；在分栏的文章里不拆开，wide 时跨两栏 */
export const DocSection = _component(
  ({ id, title, wide = false, propsTitle, children, ...rest }: DocSectionProps) => {
    const item = useColumnsItem();
    const ui = useComponent(docArticleRecipe, () => ({}));
    return () => (
      <Section
        direction="column"
        gap="md"
        {...mergeProps({ sx: [ui().parts.section.sx, item(wide ? 'all' : undefined)] }, rest)}
        data-wide={wide || undefined}
      >
        <H2 {...mergeProps<HeadingProps>({ id, size: 'xl', anchor: true }, propsTitle)}>{title}</H2>
        {children}
      </Section>
    );
  },
);
