import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Code, Kbd } from '@zerodep-dev/vue-tsx-pro-ui';
import api from 'virtual:api/DragHandleProps';
import { ApiReference } from '../../../site/ApiReference';
import { DocPage } from '../../../site/DocPage';
import { Example } from '../../../site/Example';
import { ExampleColumn, Examples } from '../../../site/Examples';
import Steps from './demo/Steps.tsx?demo';

export const meta = {
  title: 'DragHandle 拖动把手',
  description:
    '可拖动排序的列表、看板卡片、表格行前面那个握把：按下拖动，或聚焦后用键盘拿起、移动、放下。',
  order: 12,
};

export default _component(() => () => (
  <DocPage meta={meta} imports="import { DragHandle } from '@zerodep-dev/vue-tsx-pro-ui';">
    <Examples>
      <ExampleColumn>
        <Example id="steps" title="自己排的可拖动列表" demo={Steps}>
          DragHandle
          只管把手本身：握把图标、抓手光标、悬停底色、按下时不滚动页面、不出波纹。拖动、键盘与读屏播报交给{' '}
          <Code>useSortable</Code> 的 <Code>handleProps</Code>，展开在把手上即可；<Code>label</Code>{' '}
          是读屏念的名称（“移动 某某”）。聚焦把手后 <Kbd>空格</Kbd> 拿起，<Kbd>↑</Kbd> <Kbd>↓</Kbd>{' '}
          移动，再按 <Kbd>空格</Kbd> 放下。Sortable、KanbanBoard、DataTable 的行拖动、Upload
          的图片墙都用它：在 createUi / Provider 的 <Code>components.DragHandle.styles</Code>{' '}
          改一处，这几处的把手一起变；各处要更大的点击区域时用 <Code>sx</Code> 给宽高。
        </Example>
      </ExampleColumn>
    </Examples>
    <ApiReference api={api} />
  </DocPage>
));
