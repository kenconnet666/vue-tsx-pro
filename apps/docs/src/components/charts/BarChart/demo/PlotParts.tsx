// 图形的部件属性：绘图区里的节点也能单独改。最高的月份保持原色、其余变淡（propsBar 写成函数，按这根柱的行给），
// 网格线换成稀疏的点线，目标线加粗改实线、它的文字加粗（propsLabel 按标注的种类给），提示框的数值用强调色
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { BarChart } from '@zerodep-dev/vue-tsx-pro-ui/charts';

const months = [
  { month: '1 月', sales: 182 },
  { month: '2 月', sales: 156 },
  { month: '3 月', sales: 214 },
  { month: '4 月', sales: 268 },
  { month: '5 月', sales: 231 },
  { month: '6 月', sales: 247 },
];
const best = Math.max(...months.map((row) => row.sales));

const styles = css.create({
  // 不是最高的月份变淡：只冲淡填充，悬停时的浅底与提示框照旧
  muted: { fillOpacity: 0.35 },
  grid: { strokeDasharray: '1 5', strokeLinecap: 'round' },
  targetLine: { strokeWidth: 2, strokeDasharray: 'none' },
  targetLabel: { fontWeight: '_semibold' },
  tooltipValue: { color: '_accentText' },
});

export default _component(() => () => (
  <BarChart
    aria-label="上半年销售额"
    data={months}
    index="month"
    series={[{ key: 'sales', label: '销售额' }]}
    unit="万元"
    height={220}
    targets={[{ value: 240, label: '月度目标' }]}
    propsBar={({ row }) => row.sales !== best && { sx: styles.muted }}
    propsGrid={{ sx: styles.grid }}
    propsTargetLine={{ sx: styles.targetLine }}
    propsLabel={({ kind }) => kind === 'target' && { sx: styles.targetLabel }}
    propsTooltipValue={{ sx: styles.tooltipValue }}
  />
));
