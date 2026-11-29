import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Code, ColumnTable, Paragraph, type DataTableColumn } from '@zerodep-dev/vue-tsx-pro-ui';
import { DocSection } from '@zerodep-dev/vue-tsx-pro-ui/docs-kit';
import abbrApi from 'virtual:api/AbbrProps';
import blockquoteApi from 'virtual:api/BlockquoteProps';
import headingApi from 'virtual:api/HeadingProps';
import kbdApi from 'virtual:api/KbdProps';
import linkApi from 'virtual:api/LinkProps';
import listItemApi from 'virtual:api/ListItemProps';
import listApi from 'virtual:api/ListProps';
import markApi from 'virtual:api/MarkProps';
import orderedListApi from 'virtual:api/OrderedListProps';
import api from 'virtual:api/TextProps';
import { ApiReference } from '../../../site/ApiReference';
import { DocPage } from '../../../site/DocPage';
import { Example } from '../../../site/Example';
import { ExampleColumn, Examples } from '../../../site/Examples';
import Headings from './demo/Headings.tsx?demo';
import Inline from './demo/Inline.tsx?demo';
import Links from './demo/Links.tsx?demo';
import ListIcons from './demo/ListIcons.tsx?demo';
import Lists from './demo/Lists.tsx?demo';
import Numeric from './demo/Numeric.tsx?demo';
import Overflow from './demo/Overflow.tsx?demo';
import Scale from './demo/Scale.tsx?demo';
import Tones from './demo/Tones.tsx?demo';

export const meta = {
  title: 'Text 文字与列表',
  description:
    '正文、链接、标题与列表：字号、字重、色调、截断与换行；Paragraph、Strong、Em、Small、Sub、Sup、Del、Ins、Strike、Abbr、Link、Mark、Kbd、Blockquote、H1–H6，正文里的 List、OrderedList。',
  order: 0,
};

/** 行内元素：组件、渲染成的元素、什么时候用 */
interface InlineRow {
  name: string;
  element: string;
  use: string;
}

const inlineRows: InlineRow[] = [
  { name: 'Strong', element: 'strong', use: '重要的内容（不只是加粗）；默认 semibold' },
  { name: 'Em', element: 'em', use: '语气上的强调，换个位置意思就变' },
  { name: 'Small', element: 'small', use: '附注、版权、次要说明；默认 xs' },
  { name: 'Mark', element: 'mark', use: '与当前上下文相关的高亮：搜索命中、引文里要留意的一句' },
  { name: 'Kbd', element: 'kbd', use: '按键、快捷键；组合键写成几个 Kbd' },
  { name: 'Code', element: 'code', use: '行内代码、属性名、文件名（见 Code 页）' },
  {
    name: 'Sub / Sup',
    element: 'sub / sup',
    use: '下标、上标（化学式、脚注、平方米），不撑高所在的行',
  },
  {
    name: 'Del / Ins',
    element: 'del / ins',
    use: '文档的删改：删去的划线，加进来的浅绿底（不用下划线，免得和链接分不清）',
  },
  { name: 'Strike', element: 's', use: '不再有效的内容：原价、作废的日期' },
  {
    name: 'Abbr',
    element: 'abbr',
    use: '缩写：全称在提示里，悬停、键盘聚焦、触屏点按都看得到（原生的 title 只有鼠标悬停才有）',
  },
  { name: 'Blockquote', element: 'blockquote', use: '引用；source 写出处' },
];

const inlineColumns: DataTableColumn<InlineRow>[] = [
  { key: 'name', header: '组件', width: 140, cell: (row) => <Code>{row.name}</Code> },
  { key: 'element', header: '元素', width: 140, cell: (row) => <Code>{row.element}</Code> },
  { key: 'use', header: '什么时候用', wrap: true },
];

export default _component(() => () => (
  <DocPage
    wide
    meta={meta}
    imports="import { Text, Paragraph, Strong, Em, Small, Sub, Sup, Del, Ins, Strike, Abbr, Link, Mark, Kbd, Blockquote, H1, H2, List, ListItem, OrderedList } from '@zerodep-dev/vue-tsx-pro-ui';"
  >
    <Examples>
      <ExampleColumn>
        <Example id="scale" title="字号与字重" demo={Scale}>
          <Code>size</Code> 对应主题的字号档位，<Code>weight</Code> 对应字重；不写时继承上下文，
          <Code>Small</Code> 默认 xs，<Code>Strong</Code> 默认 semibold。
        </Example>
        <Example id="tones" title="色调" demo={Tones}>
          <Code>tone</Code> 取主题的文字色，与 Button、Badge 的色调同名：neutral 是正文色，muted
          用于次要说明，其余是品牌色与提示色的文字色，在每套主题下都通过对比度检查。
        </Example>
        <Example id="overflow" title="截断与换行" demo={Overflow}>
          <Code>truncate</Code> 单行省略，<Code>lineClamp</Code> 限制行数；<Code>wrap</Code> 的
          pretty 避免最后一行只剩一个字（Paragraph 默认），balance 让标题各行长度均衡。
        </Example>
        <Example id="lists" title="列表：无序、有序与嵌套" demo={Lists}>
          正文里的列表：<Code>List</Code> 是圆点，<Code>OrderedList</Code> 是编号，
          <Code>start</Code>、<Code>reversed</Code> 这些原生属性照常可用；嵌套的列表紧贴上一项。
          <Code>spacing</Code> 改项与项之间的间距。界面里的列表（待办、通知）用
          ItemList，导航、步骤这类结构用 FlexList。
        </Example>
        <Example id="list-icons" title="图标代替圆点" demo={ListIcons}>
          <Code>icon</Code> 让每项前面画一个图标（功能清单的对勾），<Code>propsIcon</Code> 改颜色；
          <Code>ListItem</Code> 的 <Code>icon</Code> 逐项覆盖。图标是装饰，读屏照常念“列表，几项”。
        </Example>
      </ExampleColumn>
      <ExampleColumn>
        <Example id="inline" title="行内语义" demo={Inline}>
          一个元素一个组件，读屏与搜索引擎都认得语义；各自什么时候用见下面的“行内元素”表。
        </Example>
        <Example id="links" title="链接" demo={Links}>
          <Code>Link</Code> 默认带下划线（WCAG
          1.4.1：正文里的链接不能只靠颜色区分）；导航这类上下文明确的地方可以
          <Code>underline="hover"</Code> 或 none。条目列表、卡片页头、指标、时间线、描述列表里的
          Link 默认就是悬停才有下划线（这些容器经 <Code>LinkUnderlineScope</Code>{' '}
          {'给默认值，显式写的优先），正文里的照旧。按钮样式的链接用 LinkButton。'}
        </Example>
        <Example id="headings" title="标题" demo={Headings}>
          H1–H6 是六个组件，默认字号依次减小；级别要连续，视觉层级用 <Code>size</Code> 单独改。
          <Code>anchor</Code> 加指向本节的锚点链接。
        </Example>
        <Example id="numeric" title="编号与数字" demo={Numeric}>
          <Code>mono</Code> 用等宽字体（编号、件号），<Code>numeric</Code>{' '}
          用等宽数字（金额、计数）：上下对齐、变化时不跳动。表格的单元格默认就是等宽数字。
        </Example>
      </ExampleColumn>
    </Examples>
    <DocSection id="inline-elements" title="行内元素">
      <Paragraph>
        按意思选元素，不按长相选：只是想要加粗、换色时用 <Code>Text</Code> 的 <Code>weight</Code>、
        <Code>tone</Code>。
      </Paragraph>
      <ColumnTable
        rows={inlineRows}
        columns={inlineColumns}
        getKey={(row) => row.name}
        aria-label="行内元素"
      />
    </DocSection>
    <ApiReference
      api={[
        api,
        headingApi,
        linkApi,
        markApi,
        kbdApi,
        abbrApi,
        blockquoteApi,
        listApi,
        orderedListApi,
        listItemApi,
      ]}
    />
  </DocPage>
));
