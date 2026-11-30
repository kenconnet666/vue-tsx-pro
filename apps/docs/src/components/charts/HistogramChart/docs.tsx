import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Code } from '@zerodep-dev/vue-tsx-pro-ui';
import api from 'virtual:api/HistogramChartProps';
import { ApiReference } from '../../../site/ApiReference';
import { DocPage } from '../../../site/DocPage';
import { Example } from '../../../site/Example';
import { ExampleColumn, Examples } from '../../../site/Examples';
import Amounts from './demo/Amounts.tsx?demo';

export const meta = {
  title: 'HistogramChart 直方图',
  description:
    '一组数值分成等宽的几档，每档一根柱子，高度是落在这一档里的个数：看订单金额、交付天数、响应时间怎么分布。',
  order: 23,
};

export default _component(() => () => (
  <DocPage
    meta={meta}
    imports="import { HistogramChart } from '@zerodep-dev/vue-tsx-pro-ui/charts';"
  >
    <Examples>
      <ExampleColumn>
        <Example id="amounts" title="直方图" demo={Amounts}>
          <Code>values</Code> 是一组数，空值不算。档数默认按 Sturges 规则（⌈log₂ n⌉ +
          1），档宽取“好看”的步长；
          <Code>bins</Code> 改档数，<Code>binWidth</Code>{' '}
          直接给档宽。每档含下界、不含上界，最后一档两头都含。它就是一张柱状图：坐标轴、提示框、读屏的数据表同
          BarChart，定制跟着 <Code>components.XYChart</Code>。
        </Example>
      </ExampleColumn>
    </Examples>
    <ApiReference api={api} />
  </DocPage>
));
