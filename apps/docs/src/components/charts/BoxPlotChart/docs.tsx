import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Code } from '@zerodep-dev/vue-tsx-pro-ui';
import api from 'virtual:api/BoxPlotChartProps';
import { ApiReference } from '../../../site/ApiReference';
import { DocPage } from '../../../site/DocPage';
import { Example } from '../../../site/Example';
import { ExampleColumn, Examples } from '../../../site/Examples';
import Delivery from './demo/Delivery.tsx?demo';

export const meta = {
  title: 'BoxPlotChart 箱线图',
  description:
    '几组数值的分布放在一起比：箱子是中间一半，中间的线是中位数，须伸到不算离群的最远处，须外的点是离群值。',
  order: 24,
};

export default _component(() => () => (
  <DocPage meta={meta} imports="import { BoxPlotChart } from '@zerodep-dev/vue-tsx-pro-ui/charts';">
    <Examples>
      <ExampleColumn>
        <Example id="delivery" title="箱线图" demo={Delivery}>
          每一行是一个类目，<Code>values</Code>{' '}
          是这一行里的一组数（字段名或函数），空值不算。四分位按线性插值（同 Excel 的
          QUARTILE.INC）；<Code>whiskers="tukey"</Code>（默认）时须伸到 1.5
          倍四分位距以内，外面的画成离群点，
          <Code>"minmax"</Code>{' '}
          时须到最小、最大值。悬停一个类目看五个数与离群值的个数，读屏的数据表列出每个类目的五个数。
        </Example>
      </ExampleColumn>
    </Examples>
    <ApiReference api={api} />
  </DocPage>
));
