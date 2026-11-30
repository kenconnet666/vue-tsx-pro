import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Code, Kbd } from '@zerodep-dev/vue-tsx-pro-ui';
import api from 'virtual:api/ZoomControlsProps';
import { ApiReference } from '../../../site/ApiReference';
import { DocPage } from '../../../site/DocPage';
import { Example } from '../../../site/Example';
import { ExampleColumn, Examples } from '../../../site/Examples';
import Picture from './demo/Picture.tsx?demo';

export const meta = {
  title: 'ZoomControls 缩放按钮',
  description:
    '缩小、当前比例、放大、适应：平移缩放的内容（画布、地图、网络图）配一组按钮，键盘与读屏用户不靠滚轮、手势也能缩放。',
  order: 6,
};

export default _component(() => () => (
  <DocPage meta={meta} imports="import { ZoomControls } from '@zerodep-dev/vue-tsx-pro-ui';">
    <Examples>
      <ExampleColumn>
        <Example id="picture" title="配合 usePanZoom" demo={Picture}>
          <Code>scale</Code> 是当前比例（1 是原大），<Code>onZoomIn</Code>、<Code>onZoomOut</Code>{' '}
          接上缩放；到了上限、下限时把 <Code>canZoomIn</Code>、<Code>canZoomOut</Code> 设成
          false。写了 <Code>onReset</Code> 时点比例回到原大，写了 <Code>onFit</Code>{' '}
          才有“适应”按钮。整组是一个工具栏：
          <Kbd>Tab</Kbd> 进入，<Kbd>←</Kbd> <Kbd>→</Kbd> 在按钮之间移动。Diagram 的
          DiagramControls、MapChart 与 GraphChart 标题行的缩放按钮都是它：在 createUi / Provider 的{' '}
          <Code>components.ZoomControls</Code> 改样式、或用 <Code>defaults</Code>{' '}
          统一字号与是否显示比例， 这几处一起变；<Code>labels</Code>{' '}
          换掉按钮的读屏名称（默认取语言包）。
        </Example>
      </ExampleColumn>
    </Examples>
    <ApiReference api={api} />
  </DocPage>
));
