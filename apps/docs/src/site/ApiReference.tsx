/**
 * 组件页的 API 小节：从类型与 JSDoc 生成的数据（virtual:api/XxxProps）按种类分表列出：属性、事件、内容、部件。
 *
 *   import api from 'virtual:api/ButtonProps';
 *   <ApiReference api={api} />
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { Code, Flex, H2, H3, Paragraph } from '@zerodep-dev/vue-tsx-pro-ui';
import {
  PropsTable,
  type ApiPropKinds,
  type ComponentApi,
} from '@zerodep-dev/vue-tsx-pro-ui/docs-kit';
import { onBeforeUnmount, onMounted } from 'vue';
import { afterFirstPaint, whenIdle } from './idle';
import { ElementAttrs, TypeRef } from './TypeRef';

/** 各种类的小节标题与顺序 */
const KINDS: [keyof ApiPropKinds, string][] = [
  ['prop', '属性'],
  ['event', '事件'],
  ['content', '内容'],
  ['part', '部件属性'],
];

const styles = css.create({
  // API 表在页面底部，打开页面时在视口外：滚到附近才排版、绘制（大组件的几张表有几千个节点）。
  // auto 记住排过一次的高度，滚回来时滚动条不跳。写在表格外层的滚动区域上：table 元素本身不吃尺寸隔离
  table: { contentVisibility: 'auto', containIntrinsicSize: 'auto 24rem' },
});

/** ApiReference 的属性 */
export interface ApiReferenceProps {
  /** 一个或几个组件的 API 数据（复合组件各部分依次列出） */
  api: ComponentApi | ComponentApi[];
}

/** 一个组件的 API 按种类分成的几张表 */
const tablesOf = (item: ComponentApi) =>
  KINDS.map(([kind, label]) => ({
    kind,
    label,
    props: item.props.filter((prop) => prop.kind === kind),
  })).filter((table) => table.props.length > 0);

/** API 小节：每个组件一组表格 */
export const ApiReference = _component(({ api }: ApiReferenceProps) => {
  const apis = () => (Array.isArray(api) ? api : [api]);
  // 表格在页面底部，打开页面时看不见，却占了换页时三四成的渲染（一页上千个单元格）：
  // 标题、说明先渲染（本页目录与 #api 锚点照常），首帧画出来以后，空闲时一张一张补上
  let shown = _state(0);
  let cancel = () => {};
  onMounted(() => {
    const total = apis().reduce((sum, item) => sum + tablesOf(item).length, 0);
    const next = () => {
      shown++;
      if (shown < total) cancel = whenIdle(next);
    };
    cancel = afterFirstPaint(next);
  });
  onBeforeUnmount(() => cancel());

  return () => {
    const list = apis();
    // 每张表在整页里排第几（按序号补上）：先算好，不在渲染里累加——下面是 Flex 的插槽，
    // shown 变了只重新渲染插槽，外面的计数器不会归零
    let offset = 0;
    const groups = list.map((item) => {
      const tables = tablesOf(item);
      const start = offset;
      offset += tables.length;
      return { item, tables, start };
    });
    return (
      <Flex direction="column" gap="lg">
        <H2 id="api" size="xl" anchor>
          API
        </H2>
        {groups.map(({ item, tables, start }) => (
          // 每个组件的那组表都带锚点（只列一个组件时也带）：类型里的 IconProps 这类链接跳到这里
          <Flex key={item.name} id={`api-${item.name}`} direction="column" gap="md">
            {list.length > 1 && (
              <H3 id={`api-${item.name}-title`} size="lg" anchor>
                {item.component}
              </H3>
            )}
            {item.description && <Paragraph tone="muted">{item.description}</Paragraph>}
            {item.root && (
              <Paragraph tone="muted" size="sm">
                {'表里没列的属性落到根元素 '}
                <Code>
                  <ElementAttrs {...item.root} />
                </Code>
                {' 上（悬停看能写哪些、哪些由组件管着）'}
              </Paragraph>
            )}
            {item.parts && (
              <Paragraph tone="muted" size="sm">
                {'部件标记：'}
                <Code>{`data-scope="${item.parts.scope}"`}</Code>
                {'，data-part 是 '}
                {item.parts.names.flatMap((name, index) => [
                  index > 0 && '、',
                  <Code key={name}>{name}</Code>,
                ])}
                {'。全局样式与测试按它选中部件，写在部件上的宽高按 border-box 算。'}
                {item.customizable && (
                  <>
                    {'能在 createUi / Provider 的 '}
                    <Code>{`components.${item.customizable}`}</Code>
                    {
                      ' 里改默认值（defaults）、各部件的样式（styles）与档位（variants，扩展了档位接口时能加新的取值）。'
                    }
                  </>
                )}
              </Paragraph>
            )}
            {tables.map(
              ({ kind, label, props }, index) =>
                start + index < shown && (
                  <PropsTable
                    key={kind}
                    props={props}
                    caption={label}
                    renderType={(prop) => <TypeRef type={prop.type} />}
                    propsRoot={{ sx: styles.table }}
                  />
                ),
            )}
          </Flex>
        ))}
      </Flex>
    );
  };
});
