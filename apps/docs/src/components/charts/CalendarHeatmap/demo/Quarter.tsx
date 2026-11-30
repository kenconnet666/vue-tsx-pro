// 一个季度的签到：from、to 指定范围，分成 4 档，周日开始
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { CalendarHeatmap } from '@zerodep-dev/vue-tsx-pro-ui/charts';

const checkins = Array.from({ length: 91 }, (_, index) => {
  const date = new Date(Date.UTC(2026, 6, 1 + index));
  return {
    date: date.toISOString().slice(0, 10),
    people: (index * 13) % 9 === 0 ? 0 : 3 + ((index * 5) % 11),
  };
}).filter((item) => item.people > 0);

export default _component(() => () => (
  <CalendarHeatmap
    aria-label="第三季度的签到人数"
    data={checkins}
    date="date"
    value="people"
    unit="人"
    from="2026-07-01"
    to="2026-09-30"
    firstDayOfWeek={0}
    bins={4}
    color="info"
  />
));
