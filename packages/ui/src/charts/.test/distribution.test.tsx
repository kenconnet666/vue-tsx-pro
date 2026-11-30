// 热力图、日历热力图、旭日图、直方图、箱线图：分档与四分位的算法，读屏的数据表，图例隐藏第一层（绘图本身见文档站的浏览器测试）
import { describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { mount } from '../../utils/.test/mount';
import { BoxPlotChart, boxPlotStats } from '../BoxPlotChart';
import { CalendarHeatmap } from '../CalendarHeatmap';
import { sequentialColor } from '../color-scale';
import { HeatmapChart } from '../HeatmapChart';
import { HistogramChart, histogramBins } from '../HistogramChart';
import { SunburstChart } from '../SunburstChart';

const head = (root: Element) =>
  [...root.querySelectorAll('thead th')].map((cell) => cell.textContent);
const rows = (root: Element) =>
  [...root.querySelectorAll('tbody tr')].map((row) => row.textContent);

describe('按数值深浅着色', () => {
  it('0 是最浅的一档、1 是基色；bins 时按档取', () => {
    expect(sequentialColor('red', 0)).toBe('color-mix(in srgb, red 12%, transparent)');
    expect(sequentialColor('red', 1)).toBe('color-mix(in srgb, red 100%, transparent)');
    expect(sequentialColor('red', 2)).toBe(sequentialColor('red', 1));
    // 分 3 档：0.4 落在第 2 档（中间那档 = 56%）
    expect(sequentialColor('red', 0.4, 3)).toBe('color-mix(in srgb, red 56%, transparent)');
  });
});

describe('HeatmapChart', () => {
  const data = [
    { day: '周一', hour: '9 时', count: 12 },
    { day: '周一', hour: '10 时', count: 30 },
    { day: '周二', hour: '9 时', count: 8 },
  ];

  it('数据表按行列出各格：列是 x，行是 y，没有数据的格子写“—”', () => {
    const root = mount(() => (
      <HeatmapChart aria-label="下单量" data={data} x="hour" y="day" value="count" />
    ));
    expect(head(root)).toEqual(['类目', '9 时', '10 时']);
    expect(rows(root)).toEqual(['周一1230', '周二8—']);
  });

  it('xOrder、yOrder 指定顺序', () => {
    const root = mount(() => (
      <HeatmapChart
        aria-label="下单量"
        data={data}
        x="hour"
        y="day"
        value="count"
        xOrder={['10 时', '9 时']}
        yOrder={['周二']}
      />
    ));
    expect(head(root)).toEqual(['类目', '10 时', '9 时']);
    expect(rows(root)).toEqual(['周二—8', '周一3012']);
  });
});

describe('CalendarHeatmap', () => {
  it('数据表列出范围里有数据的日子', () => {
    const root = mount(() => (
      <CalendarHeatmap
        aria-label="工单量"
        data={[
          { day: '2026-03-02', count: 4 },
          { day: '2026-03-04T09:30', count: 7 },
          { day: '2025-01-01', count: 99 },
        ]}
        date="day"
        value="count"
        from="2026-03-01"
        to="2026-03-07"
      />
    ));
    expect(rows(root).length).toBe(2);
    expect(rows(root)[1]).toContain('7');
  });
});

describe('SunburstChart', () => {
  const data = [
    {
      name: '研发',
      children: [
        { name: '人力', value: 60 },
        { name: '设备', value: 20 },
      ],
    },
    { name: '市场', value: 20 },
  ];

  it('数据表按层级列出路径、数值与占比；有下级的按下级相加', () => {
    const root = mount(() => <SunburstChart aria-label="预算" data={data} />);
    expect(rows(root)).toEqual(['研发8080%', '研发 / 人力6060%', '研发 / 设备2020%', '市场2020%']);
  });

  it('点图例隐藏第一层的一项：占比按剩下的重算', async () => {
    const root = mount(() => <SunburstChart aria-label="预算" data={data} />);
    root.querySelector<HTMLButtonElement>('[role="group"] button')!.click();
    await nextTick();
    expect(rows(root)).toEqual(['市场20100%']);
  });
});

describe('HistogramChart', () => {
  it('分档：档宽取好看的步长、起点对齐，最后一档含上界', () => {
    expect(histogramBins([1, 2, 3, 9, 10], { bins: 2 })).toEqual([
      { from: 0, to: 5, count: 3 },
      { from: 5, to: 10, count: 2 },
    ]);
    expect(histogramBins([], {})).toEqual([]);
    // binWidth 优先；8 正好是上界，归最后一档
    expect(histogramBins([0, 4, 8], { bins: 10, binWidth: 4 }).map((bin) => bin.count)).toEqual([
      1, 2,
    ]);
  });

  it('数据表每档一行：类目是“下界–上界”，数值是个数', () => {
    const root = mount(() => (
      <HistogramChart aria-label="金额" values={[1, 2, 3, 9, 10, null]} bins={2} />
    ));
    expect(rows(root)).toEqual(['0–53', '5–102']);
  });
});

describe('BoxPlotChart', () => {
  it('四分位按线性插值；tukey 的须到 1.5 倍四分位距以内，外面的是离群值', () => {
    expect(boxPlotStats([1, 2, 3, 4, 5, 6, 7, 8, 100])).toEqual({
      min: 1,
      q1: 3,
      median: 5,
      q3: 7,
      max: 8,
      outliers: [100],
      count: 9,
    });
    expect(boxPlotStats([1, 2, 3, 100], 'minmax')).toMatchObject({
      min: 1,
      max: 100,
      outliers: [],
    });
    expect(boxPlotStats([])).toBeNull();
  });

  it('数据表每个类目一行：五个数', () => {
    const root = mount(() => (
      <BoxPlotChart
        aria-label="交付天数"
        data={[
          { name: '华辰', days: [3, 4, 5, 6, 7] },
          { name: '恒远', days: [] as number[] },
        ]}
        index="name"
        values="days"
      />
    ));
    expect(head(root)).toEqual(['类目', '最小值', '下四分位', '中位数', '上四分位', '最大值']);
    expect(rows(root)).toEqual(['华辰34567', '恒远—————']);
  });
});
