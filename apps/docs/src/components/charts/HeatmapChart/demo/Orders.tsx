// 一周各时段的下单量：一行一天、一列一个时段，颜色越深单越多；悬停看数值
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { HeatmapChart } from '@zerodep-dev/vue-tsx-pro-ui/charts';

const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const hours = ['8 时', '10 时', '12 时', '14 时', '16 时', '18 时', '20 时', '22 时'];
// 工作日白天多、晚上少，周末午后多
const orders = days.flatMap((day, d) =>
  hours.map((hour, h) => ({
    day,
    hour,
    count: Math.max(
      2,
      Math.round(
        (d < 5
          ? 40 + 30 * Math.sin((h / 7) * Math.PI)
          : 20 + 45 * Math.sin(((h - 2) / 7) * Math.PI)) +
          ((d * 7 + h * 3) % 11),
      ),
    ),
  })),
);

export default _component(() => () => (
  <HeatmapChart
    aria-label="一周各时段的下单量"
    data={orders}
    x="hour"
    y="day"
    value="count"
    unit="单"
  />
));
