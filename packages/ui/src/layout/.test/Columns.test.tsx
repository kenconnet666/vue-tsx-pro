// 实际分几栏要浏览器排版：文档站的指南页（Choosing、Styling）在浏览器测试与截图比对里覆盖
import { describe, expect, it } from 'vitest';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { mount, styleTextOf } from '../../utils/.test/mount';
import {
  Columns,
  ColumnsItem,
  createColumns,
  useColumnsBoundary,
  useColumnsItem,
} from '../Columns';

const render = (node: Parameters<typeof mount>[0]) => mount(node).firstElementChild as HTMLElement;

describe('Columns', () => {
  it('栏宽、栏数、间距是动态样式；间距档位换成主题变量，其他长度原样', () => {
    const root = render(() => (
      <Columns minColumnWidth="30rem" maxColumns={2} gap="3rem">
        <ColumnsItem>a</ColumnsItem>
      </Columns>
    ));
    expect(root.tagName).toBe('DIV');
    const style = styleTextOf(root);
    expect(style).toContain('30rem');
    expect(style).toContain('3rem');
    const token = render(() => <Columns gap="md">a</Columns>);
    expect(styleTextOf(token)).toContain('--vtp-space-md');
  });

  it('ColumnsItem 在 Columns 里不拆开、有下间距，span="all" 跨所有栏；不在 Columns 里时什么都不加', () => {
    const root = render(() => (
      <Columns gap="2rem">
        <ColumnsItem>a</ColumnsItem>
        <ColumnsItem span="all">b</ColumnsItem>
      </Columns>
    ));
    const [first, wide] = [...root.children] as HTMLElement[];
    expect(styleTextOf(first!)).toContain('2rem');
    // 每个元素合成一个类：跨栏的多了 column-span，是另一个类
    expect(wide!.className).not.toBe(first!.className);
    expect(first!.className).not.toBe('');
    const alone = render(() => <ColumnsItem>c</ColumnsItem>);
    expect(alone.className).toBe('');
  });

  it('useColumnsBoundary：里面另起布局的项，内层的项不再当成栏里的项', () => {
    const Inner = _component(() => {
      const item = useColumnsItem();
      return () => <p {...({ class: JSON.stringify(item()) } as object)}>x</p>;
    });
    const Row = _component(() => {
      useColumnsBoundary();
      return () => <Inner />;
    });
    const root = render(() => (
      <Columns>
        <Row />
      </Columns>
    ));
    expect(root.querySelector('p')!.className).toBe('[]');
  });

  it('createColumns 生成其他语义标签的组件；列表标签补上 role="list"', () => {
    const List = createColumns('ul', 'ColumnsList');
    const el = render(() => (
      <List>
        <li>a</li>
      </List>
    ));
    expect(el.tagName).toBe('UL');
    expect(el.getAttribute('role')).toBe('list');
  });
});
