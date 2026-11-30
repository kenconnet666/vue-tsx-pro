// 各供应商的交付天数：箱子是中间一半，线是中位数，须外的点是离群值；悬停看五个数
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { BoxPlotChart } from '@zerodep-dev/vue-tsx-pro-ui/charts';

const suppliers = [
  { name: '华辰精密', days: [5, 6, 6, 7, 7, 7, 8, 8, 9, 10, 18] },
  { name: '恒远机电', days: [8, 9, 10, 11, 12, 12, 13, 14, 15, 16] },
  { name: '南方液压', days: [4, 4, 5, 5, 5, 6, 6, 6, 7, 21, 24] },
  { name: '海川五金', days: [10, 12, 13, 15, 16, 18, 19, 20, 22, 25] },
];

export default _component(() => () => (
  <BoxPlotChart
    aria-label="各供应商的交付天数"
    data={suppliers}
    index="name"
    values="days"
    unit="天"
  />
));
