import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Code, Kbd } from '@zerodep-dev/vue-tsx-pro-ui';
import api from 'virtual:api/InlineEditProps';
import { ApiReference } from '../../../site/ApiReference';
import { DocPage } from '../../../site/DocPage';
import { Example } from '../../../site/Example';
import { ExampleColumn, Examples } from '../../../site/Examples';
import { KeyboardReference } from '../../../site/KeyboardReference';
import Save from './demo/Save.tsx?demo';
import Task from './demo/Task.tsx?demo';

export const meta = {
  title: 'InlineEdit 原地编辑',
  description:
    '平时是一段文字，点一下就地变成输入框，回车保存、Esc 取消：标题、备注、属性面板里的一个值，不必为改一个字弹出对话框。',
  order: 30,
};

export default _component(() => () => (
  <DocPage wide meta={meta} imports="import { InlineEdit } from '@zerodep-dev/vue-tsx-pro-ui';">
    <Examples>
      <ExampleColumn>
        <Example id="task" title="标题与备注" demo={Task}>
          <Code>_value</Code>{' '}
          双向绑定，保存后才写回；文字是一个按钮，读屏念“名称，当前值”，右边的笔在悬停、聚焦时出现。
          <Code>multiline</Code> 时编辑用 Textarea，<Kbd>Ctrl</Kbd> / <Kbd>⌘</Kbd> +{' '}
          <Kbd>Enter</Kbd> 保存；空着时显示 <Code>placeholder</Code>。失去焦点默认也保存（
          <Code>submitOnBlur</Code>）。
        </Example>
      </ExampleColumn>
      <ExampleColumn>
        <Example id="save" title="保存要请求后端" demo={Save}>
          <Code>onSave</Code> 可以返回 Promise：等待时转圈、不能再改；返回或 reject
          一段文字时留在编辑状态，下面写出原因，值不改。没有改动时保存等于取消，不调用{' '}
          <Code>onSave</Code>。
        </Example>
      </ExampleColumn>
    </Examples>
    <KeyboardReference
      keys={[
        ['Enter / F2', '在文字上：开始编辑'],
        ['Enter', '单行：保存（多行时是换行）'],
        ['Ctrl / ⌘ + Enter', '多行：保存'],
        ['Esc', '取消，回到原来的值'],
      ]}
    >
      保存、取消后焦点回到文字上。
    </KeyboardReference>
    <ApiReference api={api} />
  </DocPage>
));
