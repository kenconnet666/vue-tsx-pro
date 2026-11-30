// 订单金额的分布：每档一根柱子，高度是落在这一档的订单数
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { HistogramChart } from '@zerodep-dev/vue-tsx-pro-ui/charts';

// 大多数订单在 200–600 元，少数大单拉出长尾
const amounts = Array.from({ length: 240 }, (_, index) => {
  const u = ((index * 37) % 101) / 101;
  const v = ((index * 53) % 97) / 97;
  return Math.round(380 + 140 * (u + v - 1) * 2 + (index % 17 === 0 ? 900 : 0));
});

export default _component(() => () => (
  <HistogramChart
    aria-label="订单金额的分布"
    values={amounts}
    unit="单"
    valueFormat={{ maximumFractionDigits: 0 }}
  />
));
