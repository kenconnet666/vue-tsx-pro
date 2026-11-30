import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Code } from '@zerodep-dev/vue-tsx-pro-ui';
import api from 'virtual:api/SunburstChartProps';
import { ApiReference } from '../../../site/ApiReference';
import { DocPage } from '../../../site/DocPage';
import { Example } from '../../../site/Example';
import { ExampleColumn, Examples } from '../../../site/Examples';
import Budget from './demo/Budget.tsx?demo';

export const meta = {
  title: 'SunburstChart 旭日图',
  description:
    '层级数据画成一圈一圈的环：里圈是上级、外圈是下级，角度按数值分，看整体里各层级占多少。',
  order: 22,
};

export default _component(() => () => (
  <DocPage
    meta={meta}
    imports="import { SunburstChart } from '@zerodep-dev/vue-tsx-pro-ui/charts';"
  >
    <Examples>
      <ExampleColumn>
        <Example id="budget" title="旭日图" demo={Budget}>
          <Code>data</Code> 是第一层的节点，<Code>children</Code> 是下级；叶子写 <Code>value</Code>
          ，有下级的按下级相加。第一层按顺序取色板（<Code>color</Code>{' '}
          可以按节点给），下级逐层变浅（<Code>fade</Code>
          ）。中间写合计，悬停一块时换成它的数值与名字；点图例隐藏第一层的一项，占比按剩下的重算。
          <Code>innerRadius</Code> 为 0 时是实心的。
        </Example>
      </ExampleColumn>
    </Examples>
    <ApiReference api={api} />
  </DocPage>
));
