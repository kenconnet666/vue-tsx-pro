/** 指南：写样式。css.create / attrs / sx、主题 token、状态与条件、随状态变的样式，以及定制组件 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import {
  Alert,
  Code,
  CodeBlock,
  ColumnTable,
  Paragraph,
  type DataTableColumn,
} from '@zerodep-dev/vue-tsx-pro-ui';
import { DocRow, DocSection } from '@zerodep-dev/vue-tsx-pro-ui/docs-kit';
import type { VNodeChild } from 'vue';
import ComponentStyles from '../demo/ComponentStyles.tsx?demo';
import StyleBasics from '../demo/StyleBasics.tsx?demo';
import StyleDynamic from '../demo/StyleDynamic.tsx?demo';
import StyleStates from '../demo/StyleStates.tsx?demo';
import { DocPage } from '../../site/DocPage';
import { Example } from '../../site/Example';

const meta = {
  title: 'Styling 写样式',
  description:
    '写法像 StyleX 的运行时样式：css.create、attrs 与 sx，主题 token 的字符串写法，状态跟着 DOM 走的条件别名，状态变化不重新渲染组件的动态样式，以及用 createUi / Provider 的 styles 定制组件。',
};

const basics = `import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';

const styles = css.create({
  card: {
    // 整个值是 token：直接写字符串
    padding: '_lg',
    borderRadius: '_lg',
    // 按条件取值
    borderColor: { default: '_borderMuted', _hover: '_border' },
    // 值里夹着 token：模板字符串里的 t
    transition: \`border-color \${t.durations.md} \${t.easings.standard}\`,
  },
  featured: { borderColor: '_accentBorder' },
});

// 原生元素：attrs 合成一个类
<section {...css.attrs(styles.card, featured && styles.featured)} />
// 组件：sx，一次性的覆盖直接写对象
<Card sx={[styles.card, { marginTop: '_md' }]} />`;

const customize = `createUi({
  components: {
    Button: {
      defaults: { radius: 'full' },
      styles: { root: { letterSpacing: '0.02em' } },
      variants: { variant: { outline: { root: { borderStyle: 'dashed' } } } },
    },
  },
});

/* 宿主自己的 CSS 按部件选中，不依赖生成的类名 */
[data-scope='alert'][data-part='title'] { letter-spacing: 0.01em; }`;

const parts = `// 部件是原生元素：原生属性加 sx
<Dialog propsTitle={{ sx: { letterSpacing: '0.02em' }, 'data-test': 'title' }} />
// 部件是另一个组件：那个组件的属性
<Button icon={Plus} propsIcon={{ size: 'lg' }}>新建</Button>
// 按项的部件：写成函数，按每一项算
<BarChart propsBar={(row) => ({ sx: row.value > 100 && styles.hot })} />`;

const partRows: Row[] = [
  {
    code: "PartProps<'span'>",
    note: '部件是原生元素：那个元素的属性（class、style、data-*、aria-*、事件）加 sx，sx 排在组件自己的样式之后',
  },
  {
    code: "PartProps<'button', 'type' | 'disabled'>",
    note: '第二个参数是组件自己管的属性：从类型里去掉，写了类型检查报错（不然会被悄悄盖掉）',
  },
  {
    code: 'Partial<IconProps>',
    note: '部件是另一个组件：那个组件的属性都能给，与组件给的默认值合并；类型名能点，跳到它的 API',
  },
  {
    code: "PartProps<'li'> | ((item, index) => …)",
    note: '按项的部件（列表的行、图表的柱）：写成函数按每一项算，突出某一行、某一根',
  },
];

const ALIAS_NOTES: Record<string, string> = {
  _hover: '悬停',
  _active: '按下',
  _focus: '获得焦点',
  _focusVisible: '键盘聚焦（焦点环）',
  _focusWithin: '自己或里面有焦点',
  _disabled: '不可用',
  _selected: '选中',
  _checked: '勾选',
  _indeterminate: '半选',
  _pressed: '按下的开关按钮',
  _expanded: '展开',
  _open: '打开（details、dialog、弹层）',
  _current: '当前项',
  _invalid: '校验不通过',
  _readonly: '只读',
  _highlighted: '键盘高亮的选项',
  _dragging: '拖动中',
  _placeholder: '占位文字',
  _forcedColors: '高对比模式',
  _reducedMotion: '减少动态效果',
  _rtl: '从右到左排版',
};

/** 一行：代码写法、说明 */
interface Row {
  code: string;
  note: VNodeChild;
}

const codeColumns = (code: string, note: string): DataTableColumn<Row>[] => [
  { key: 'code', header: code, width: 260, wrap: true, cell: (row) => <Code>{row.code}</Code> },
  { key: 'note', header: note, wrap: true, cell: (row) => row.note },
];

const aliasRows = Object.entries(css.conditions).map(([alias, selector]) => ({
  alias,
  note: ALIAS_NOTES[alias] ?? '',
  selector,
}));

const aliasColumns: DataTableColumn<(typeof aliasRows)[number]>[] = [
  { key: 'alias', header: '别名', width: 170, cell: (row) => <Code>{row.alias}</Code> },
  { key: 'note', header: '状态', width: 200, wrap: true },
  { key: 'selector', header: '展开成', wrap: true, cell: (row) => <Code>{row.selector}</Code> },
];

const dynamicRows: Row[] = [
  { code: 'styles.bar(item.width)', note: '调用本文件的动态样式：值变了改元素上的变量' },
  { code: 'item.hot && styles.hot', note: '按条件加的样式：条件变了换类' },
  { code: 'cond ? styles.a : styles.b', note: '二选一：同上' },
  { code: 'styles[key]', note: '按键取：读到的状态在渲染里没有别处用到时' },
  {
    code: 'css.bind(styles.bar, () => [width])',
    note: '从别的文件导入的动态样式：手写绑定',
  },
  { code: 'css.select(() => cond && styles.x)', note: '从别的文件导入的条件样式：手写绑定' },
];

const customizeRows: Row[] = [
  { code: 'sx', note: '一处覆盖：组件的根元素' },
  { code: 'propsXxx.sx', note: '一处覆盖：部件（如 propsTitle）' },
  { code: 'defaults', note: '档位的默认值（createUi / Provider 的 components 里）' },
  { code: 'styles', note: '追加在组件自己的样式之后' },
  { code: 'variants', note: '某个档位取值的样式' },
  {
    code: 'data-scope / data-part',
    note: '用配方写的组件，部件都带：宿主的 CSS、端到端测试按部件选中，不依赖生成的类名',
  },
];

export default _component(() => () => (
  <DocPage meta={meta} columns>
    <DocRow>
      <DocSection id="basics" title="写法">
        <Paragraph>
          样式写在 <Code>css.create</Code> 里，原生元素用 <Code>css.attrs</Code> 展开、组件用{' '}
          <Code>sx</Code> 传；后写的按属性覆盖先写的，<Code>false</Code>、<Code>null</Code>{' '}
          会被忽略，按条件组合样式直接写 <Code>cond && styles.x</Code>
          。每个元素合成一个类，规则在第一次用到时插入页面。
        </Paragraph>
        <CodeBlock code={basics} lang="tsx" />
        <Alert tone="info" title="直接写主题 token">
          颜色、间距、圆角、阴影、动效都来自主题 token：值整个是 token 时写 <Code>'_md'</Code>{' '}
          这样的字符串（属性在对照表里时可以省掉组名，表外写 <Code>'_space.md'</Code>
          ），补全只列这一组，悬停能看到说明与取值；值里夹着 token 时写模板字符串里的{' '}
          <Code>t.组.名</Code>。写错的 token 在第一次用到那段样式时报错。
        </Alert>
      </DocSection>
      <Example id="example" title="一组价格卡片" demo={StyleBasics}>
        样式、条件取值（<Code>:hover</Code>、<Code>@container</Code>）、token 短写、模板字符串里的{' '}
        <Code>t</Code>，以及直接写对象的 <Code>sx</Code>。
      </Example>
    </DocRow>

    <DocSection id="states" title="状态跟着 DOM 走" wide>
      <Paragraph>
        选中、展开、不可用这类状态本来就写在 DOM 上（<Code>aria-selected</Code>、
        <Code>data-state</Code>），样式用条件别名直接跟着它走，渲染里不必再按状态拼样式；使用方的{' '}
        <Code>sx</Code> 也能只改某个状态：
        <Code>{"{ color: { default: null, _selected: 'red' } }"}</Code>（<Code>null</Code>{' '}
        表示这个条件以外不改）。一个别名合并了原生、ARIA 与 data 几种写法：
      </Paragraph>
      <ColumnTable
        rows={aliasRows}
        columns={aliasColumns}
        getKey={(row) => row.alias}
        aria-label="条件别名"
      />
    </DocSection>

    <DocRow>
      <DocSection id="when" title="按别的元素的状态">
        <Paragraph>
          按另一个元素的状态取样式用 <Code>css.when</Code>：给被观察的元素挂一个{' '}
          <Code>css.defineMarker('名字')</Code>，子元素写{' '}
          <Code>{"[css.when.ancestor(':hover', marker)]: 1"}</Code>
          ；兄弟用 <Code>siblingBefore</Code>、<Code>siblingAfter</Code>、<Code>anySibling</Code>。
        </Paragraph>
        <Paragraph>
          不写组合符（<Code>+</Code>、<Code>~</Code>、<Code>&gt; *</Code>
          ）：一个元素的样式只由它自己的类描述，<Code>sx</Code>{' '}
          的覆盖才可预测；元素之间的间距用父元素的 <Code>gap</Code>。
        </Paragraph>
      </DocSection>
      <Example id="states-example" title="文件夹列表" demo={StyleStates}>
        当前项、不可用、悬停、键盘聚焦都由 DOM
        上的属性决定样式；行的底色按里面的按钮是不是当前项取（
        <Code>css.when.descendant</Code>），删除按钮按这一行的悬停与焦点显示（
        <Code>css.when.ancestor</Code>），都靠标记。
      </Example>
    </DocRow>

    <DocRow>
      <DocSection id="dynamic" title="随状态变的样式">
        <Paragraph>
          <Code>create</Code> 里写成函数的是动态样式：
          <Code>{'bar: (width: number) => ({ width })'}</Code>
          。一直没变过的属性写进类里，值变过的转成元素上的 CSS
          变量，之后值怎么变类名都不变。编译器把渲染里随状态变的样式改成元素上的绑定，状态变化时由元素自己的
          effect 改变量、换类，组件不重新渲染：
        </Paragraph>
        <ColumnTable
          rows={dynamicRows}
          columns={codeColumns('写法', '怎么更新')}
          getKey={(row) => row.code}
          aria-label="编译成绑定的写法"
        />
        <Alert tone="info" title="在 devtools 里看">
          这些更新不经过组件渲染，Vue devtools
          的组件更新里没有它们：开发模式下每次更新记在时间线的“样式绑定”一层（组件、元素、换了什么类、改了哪些变量）。值一直在变的（宽度、进度）用动态样式，不要写成对象的{' '}
          <Code>sx</Code>：每个新值都会多一条规则。
        </Alert>
      </DocSection>
      <Example id="dynamic-example" title="任务进度" demo={StyleDynamic}>
        拖动滑块改每一行的进度、切换延期：变的是元素上的变量与类，行组件的渲染次数不变。
      </Example>
    </DocRow>

    <DocRow>
      <DocSection id="customize" title="定制组件">
        <Paragraph>
          一处覆盖用 <Code>sx</Code>；整个应用或一块区域统一换样式用{' '}
          <Code>createUi({'{ components }'})</Code> 与 <Code>{'<Provider components>'}</Code>
          ，一个组件的定制写在一处：
        </Paragraph>
        <ColumnTable
          rows={customizeRows}
          columns={codeColumns('写在哪', '改什么')}
          getKey={(row) => row.code}
          aria-label="定制组件的写法"
        />
        <Paragraph>
          组件的样式、每层定制（内层 Provider 排在外层之后）、使用方的 <Code>sx</Code>{' '}
          各进一个级联层，后面的盖过前面的；宿主自己不分层的 CSS 盖过整个组件库。
        </Paragraph>
        <CodeBlock code={customize} lang="tsx" />
      </DocSection>
      <Example id="customize-example" title="一块区域换个样子" demo={ComponentStyles}>
        右边那张卡片套了一层 <Code>Provider</Code>：组件自己有的选项改默认值（<Code>defaults</Code>
        ：按钮全圆、标记用描边浅底），选项以外的样式写进 <Code>styles</Code>
        （字距、标记大写），某个档位取值的写进 <Code>variants</Code>
        （描边按钮改成虚线）。有的组件还把自己的状态交给
        <Code>variants</Code>（勾选类控件的 <Code>kind</Code>、<Code>checked</Code>、
        <Code>invalid</Code>），类型里列着能写哪些。
      </Example>
    </DocRow>

    <DocRow>
      <DocSection id="parts" title="部件属性">
        <Paragraph>
          组件里的每个节点都是部件，带 <Code>data-part</Code>，都能用 <Code>propsXxx</Code>{' '}
          传属性（名字同样式里的部件名）。三层按顺序合并：组件给的默认值 → 使用方的 propsXxx →
          组件必须管的属性；class、style、sx 拼起来，事件两边都调。API
          表里的类型是下面几种写法；表里的 <Code>PartProps</Code>、<Code>IconProps</Code>{' '}
          这类名字可以悬停，看底层元素能写的属性、组件管着的属性、另一个组件的属性（卡片里还能接着悬停）：
        </Paragraph>
        <ColumnTable
          rows={partRows}
          columns={codeColumns('类型', '意思')}
          getKey={(row) => row.code}
          aria-label="部件属性的类型"
        />
      </DocSection>
      <DocSection id="parts-code" title="写法">
        <CodeBlock code={parts} lang="tsx" />
      </DocSection>
    </DocRow>
  </DocPage>
));
