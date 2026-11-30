// 年度预算的构成：部门 → 科目 → 明细，一圈一层；悬停一块看路径、数值与占比，中间的字换成它
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { SunburstChart } from '@zerodep-dev/vue-tsx-pro-ui/charts';

const budget = [
  {
    name: '研发',
    children: [
      {
        name: '人力',
        children: [
          { name: '工资', value: 420 },
          { name: '社保', value: 96 },
        ],
      },
      { name: '设备', value: 120 },
      { name: '云服务', value: 64 },
    ],
  },
  {
    name: '市场',
    children: [
      { name: '投放', value: 180 },
      { name: '活动', value: 75 },
    ],
  },
  {
    name: '运营',
    children: [
      { name: '客服', value: 90 },
      { name: '物流', value: 140 },
    ],
  },
  { name: '行政', value: 60 },
];

export default _component(() => () => (
  <SunburstChart aria-label="年度预算的构成" data={budget} unit="万元" />
));
