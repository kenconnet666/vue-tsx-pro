import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Code } from '@zerodep-dev/vue-tsx-pro-ui';
import api from 'virtual:api/CalendarHeatmapProps';
import { ApiReference } from '../../../site/ApiReference';
import { DocPage } from '../../../site/DocPage';
import { Example } from '../../../site/Example';
import { ExampleColumn, Examples } from '../../../site/Examples';
import Quarter from './demo/Quarter.tsx?demo';
import Tickets from './demo/Tickets.tsx?demo';

export const meta = {
  title: 'CalendarHeatmap 日历热力图',
  description:
    '一天一格、一列一周，按数值深浅着色：看一段时间里每天的活跃程度（提交、签到、工单量、发货量）。',
  order: 21,
};

export default _component(() => () => (
  <DocPage
    wide
    meta={meta}
    imports="import { CalendarHeatmap } from '@zerodep-dev/vue-tsx-pro-ui/charts';"
  >
    <Examples>
      <ExampleColumn>
        <Example id="year" title="一年" demo={Tickets}>
          <Code>date</Code> 是 ISO 日期的字段（带时间的取日期部分），<Code>value</Code>{' '}
          是数值。范围默认是到最后一天为止的 52
          周；上方写月份，左侧写隔行的星期名，一周从哪天开始按语言。悬停看日期与数值，读屏的数据表列出有数据的日子。
        </Example>
      </ExampleColumn>
      <ExampleColumn>
        <Example id="range" title="指定范围与分档" demo={Quarter}>
          <Code>from</Code>、<Code>to</Code> 指定范围；<Code>firstDayOfWeek</Code>{' '}
          覆盖一周的第一天（0 是周日）；<Code>bins</Code> 分档着色，<Code>color</Code>{' '}
          换基色。没有数据的日子是底色。
        </Example>
      </ExampleColumn>
    </Examples>
    <ApiReference api={api} />
  </DocPage>
));
