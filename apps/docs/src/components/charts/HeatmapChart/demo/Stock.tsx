// 各仓库各品类的库存：格子里写数，分成 4 档着色（相邻两档差别明显），用 success 色
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { HeatmapChart } from '@zerodep-dev/vue-tsx-pro-ui/charts';

const stock = [
  { warehouse: '华东仓', category: '轴承', qty: 1280 },
  { warehouse: '华东仓', category: '密封件', qty: 960 },
  { warehouse: '华东仓', category: '液压阀', qty: 86 },
  { warehouse: '华东仓', category: '紧固件', qty: 4200 },
  { warehouse: '华南仓', category: '轴承', qty: 420 },
  { warehouse: '华南仓', category: '密封件', qty: 9600 },
  { warehouse: '华南仓', category: '液压阀', qty: 310 },
  { warehouse: '西南仓', category: '轴承', qty: 160 },
  { warehouse: '西南仓', category: '液压阀', qty: 1500 },
  { warehouse: '西南仓', category: '紧固件', qty: 2300 },
];

export default _component(() => () => (
  <HeatmapChart
    aria-label="各仓库各品类的库存"
    data={stock}
    x="category"
    y="warehouse"
    value="qty"
    unit="件"
    color="success"
    bins={4}
    showValues
    height={200}
  />
));
