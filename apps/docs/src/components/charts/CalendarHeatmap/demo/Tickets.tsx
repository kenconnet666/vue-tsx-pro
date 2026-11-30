// 过去一年每天的工单量：一列一周，颜色越深单越多；悬停看日期与数值
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { CalendarHeatmap } from '@zerodep-dev/vue-tsx-pro-ui/charts';

/** 从 2025-11-30 起的 365 天：工作日多、周末少，每月中旬有一波高峰 */
const tickets = Array.from({ length: 365 }, (_, index) => {
  const date = new Date(Date.UTC(2025, 10, 30 + index));
  const weekday = date.getUTCDay();
  const day = date.getUTCDate();
  const base = weekday === 0 || weekday === 6 ? 2 : 8;
  return {
    day: date.toISOString().slice(0, 10),
    count: base + Math.round(6 * Math.exp(-(((day - 15) / 4) ** 2))) + ((index * 7) % 5),
  };
});

export default _component(() => () => (
  <CalendarHeatmap
    aria-label="过去一年的工单量"
    data={tickets}
    date="day"
    value="count"
    unit="单"
  />
));
