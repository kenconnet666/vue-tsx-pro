// 图表内部节点的部件属性：propsXxx 落到对应的节点（保留 data-part），函数形式按项给，几何属性是受管的；
// 提示框从 ChartFrame 拿到部件属性。各图表完整的绘制见文档站的浏览器测试
import { describe, expect, it } from 'vitest';
import { mount } from '../../utils/.test/mount';
import { ChartFrame, chartTooltip } from '../frame';
import { chartBars } from '../marks';
import { ChartTooltipBox, chartAxis } from '../plot';
import { useRecipe } from '../../config/styles';
import { xyChartRecipe, type XYChartContext } from '../XYChart';

/** 没有定制时的部件层（不在组件里，直接给一份空的定制） */
const layers = useRecipe(xyChartRecipe, { styles: {} } as never);

const plot = { left: 40, top: 10, width: 200, height: 100 };

interface Row {
  month: string;
  sales: number;
}
const rows: Row[] = [
  { month: '1 月', sales: 10 },
  { month: '2 月', sales: 30 },
  { month: '3 月', sales: 20 },
];

/** 最小的绘制上下文：三个类目、数值 0–40 */
function context(parts: XYChartContext<Row>['parts']): XYChartContext<Row> {
  return {
    series: [{ key: 'sales', label: '销售额', color: 'red' }],
    rows,
    horizontal: false,
    plot,
    step: 60,
    domain: [0, 40],
    category: (_, index) => 70 + index * 60,
    value: (value) => 110 - value * 2.5,
    valueOf: (series, row) => row[series.key as 'sales'],
    stacks: new Map(),
    point: (c, v) => [c, v],
    hovered: null,
    parts,
    layers,
  };
}

describe('图表的部件属性', () => {
  it('坐标轴：propsGrid、propsTick 落到网格线与刻度文字上，坐标改不了', () => {
    const root = mount(() => (
      <svg>
        {chartAxis({
          side: 'left',
          ticks: [
            { position: 20, label: '40' },
            { position: 110, label: '0' },
          ],
          plot,
          grid: true,
          parts: {
            propsGrid: { class: 'my-grid', x1: 999 },
            propsTick: { 'aria-label': 'tick' },
          },
        })}
      </svg>
    ));
    const lines = [...root.querySelectorAll('line')];
    expect(lines).toHaveLength(2);
    expect(lines.every((line) => line.classList.contains('my-grid'))).toBe(true);
    expect(lines[0]!.getAttribute('data-part')).toBe('grid');
    // 位置是组件算的：使用方写的 x1 不生效
    expect(lines[0]!.getAttribute('x1')).toBe('40');
    const ticks = [...root.querySelectorAll('text')];
    expect(ticks.map((tick) => tick.getAttribute('aria-label'))).toEqual(['tick', 'tick']);
    expect(ticks[0]!.getAttribute('data-part')).toBe('tick');
  });

  it('柱：propsBar 写成函数时按这根柱（系列、行）给，只突出最高的一根；data-index 照旧', () => {
    const root = mount(() => (
      <svg>
        {chartBars(
          context({
            propsBar: ({ row, series }) =>
              row.sales === 30 && { class: 'best', 'aria-label': `${series} ${row.month}` },
          }),
          context({}).series,
          { radius: 4 },
        )}
      </svg>
    ));
    const bars = [...root.querySelectorAll<SVGPathElement>('path[data-part="bar"]')];
    expect(bars).toHaveLength(3);
    expect(bars.map((bar) => bar.classList.contains('best'))).toEqual([false, true, false]);
    expect(bars[1]!.getAttribute('aria-label')).toBe('sales 2 月');
    expect(bars.map((bar) => bar.dataset.index)).toEqual(['0', '1', '2']);
  });

  it('提示框：ChartFrame 把 propsTooltip、propsTooltipXxx、propsSwatch 交给绘图区里的提示框', () => {
    const root = mount(() => (
      <ChartFrame
        aria-label="销售额"
        height={120}
        legend={[]}
        hiddenKeys={[]}
        onLegendToggle={() => {}}
        loading={false}
        skeleton={null}
        isEmpty={false}
        table={{ columns: ['月份', '销售额'], rows: [] }}
        propsTooltip={{ class: 'my-tip', style: { transform: 'none' } }}
        propsTooltipRow={{ class: 'my-row' }}
        propsTooltipValue={{ title: 'value' }}
        propsSwatch={{ class: 'my-swatch' }}
        plot={
          <ChartTooltipBox
            tip={{
              x: 10,
              y: 10,
              content: chartTooltip('2 月', [{ label: '销售额', color: 'red', value: '30' }]),
            }}
            width={200}
          />
        }
      />
    ));
    const tip = root.querySelector<HTMLElement>('[data-part="tooltip"]')!;
    expect(tip.classList.contains('my-tip')).toBe(true);
    // 位置是受管的：使用方的 transform 盖不掉
    expect(tip.style.transform).toContain('translate(24px, 10px)');
    expect(tip.querySelector('[data-part="tooltipRow"]')!.classList.contains('my-row')).toBe(true);
    expect(tip.querySelector('[data-part="tooltipValue"]')!.getAttribute('title')).toBe('value');
    expect(tip.querySelector('[data-part="swatch"]')!.classList.contains('my-swatch')).toBe(true);
  });
});
