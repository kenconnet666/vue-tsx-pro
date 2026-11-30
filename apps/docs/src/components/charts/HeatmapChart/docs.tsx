import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Code } from '@zerodep-dev/vue-tsx-pro-ui';
import api from 'virtual:api/HeatmapChartProps';
import { ApiReference } from '../../../site/ApiReference';
import { DocPage } from '../../../site/DocPage';
import { Example } from '../../../site/Example';
import { ExampleColumn, Examples } from '../../../site/Examples';
import Orders from './demo/Orders.tsx?demo';
import Stock from './demo/Stock.tsx?demo';

export const meta = {
  title: 'HeatmapChart 热力图',
  description:
    '行 × 列的矩阵，每格按数值深浅着色，一眼看出哪里多、哪里少：各时段的下单量、各仓各品类的库存。自己用 SVG 画，跟随主题。',
  order: 20,
};

export default _component(() => () => (
  <DocPage
    wide
    meta={meta}
    imports="import { HeatmapChart } from '@zerodep-dev/vue-tsx-pro-ui/charts';"
  >
    <Examples>
      <ExampleColumn>
        <Example id="orders" title="热力图" demo={Orders}>
          每一行数据是一格：<Code>x</Code>、<Code>y</Code> 是两个维度的字段，<Code>value</Code>{' '}
          是数值；顺序按出现的先后，<Code>xOrder</Code>、<Code>yOrder</Code> 可以指定。颜色是{' '}
          <Code>color</Code>（默认 accent）按比例混进底色，下方是“低 →
          高”的色带。悬停看行、列与数值，读屏的数据表按行列出各格。
        </Example>
      </ExampleColumn>
      <ExampleColumn>
        <Example id="stock" title="分档与格子里的数" demo={Stock}>
          <Code>bins</Code> 分成几档着色，相邻两档差别明显；<Code>showValues</Code>{' '}
          在放得下的格子里写数。没有数据的格子是底色。<Code>gap</Code> 是格子之间的空，和{' '}
          <Code>color</Code> 一样可以在 <Code>components.HeatmapChart.defaults</Code> 统一设置。
        </Example>
      </ExampleColumn>
    </Examples>
    <ApiReference api={api} />
  </DocPage>
));
