/**
 * 各种图表共用的外层结构：外层 figure、单位与图例、绘图区（加载中的骨架、空状态、图表自己画的 SVG）、
 * 给读屏的数据表、导出菜单；还有提示框的内容与数值的文字。
 *
 *   <ChartFrame unit="万元" legend={items} hiddenKeys={hidden} onLegendToggle={toggle} loading={loading}
 *     isEmpty={rows.length === 0} skeleton={…} table={{ columns, rows }} plotRef={area.ref} plot={<svg …/>} />
 *
 * 外观全走主题 tokens；系列颜色是 CSS 变量，切换主题、改品牌色都不用重画。
 * 绘图区对读屏隐藏，数据由同样内容的表格读出。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { Download, FileSpreadsheet, ImageDown } from '@lucide/icons';
import { ButtonBase, type ButtonBaseProps } from '../base/ButtonBase';
import { IconButton } from '../base/IconButton';
import { Menu, MenuItem } from '../overlay/Menu';
import { tableToCsv } from '../table/csv';
import { downloadFile } from '../utils/dom/download';
import { backgroundOf, rasterizeSvg } from '../utils/dom/rasterize';
import {
  chartNode,
  chartRecipe,
  provideChartTooltipParts,
  useChartTooltipParts,
  type ChartSwatchParts,
  type ChartTooltipParts,
} from './plot';
import { useComponent } from '../config/components';
import { useLang } from '../config/context';
import { useFormat, type NumericFormat } from '../config/lang/format';
import { borderWidths } from '../config/theme/tokens';
import { Empty } from '../feedback/Empty';
import type { NumericValue } from '../utils/data/numeric';
import { hasContent, mergeAttrs, mergePartProps, type PartProps } from '../utils/props';

/** 图例里的一项 */
export interface ChartLegendItem {
  /** 系列（或扇区）的 key */
  key: string;
  /** 显示的名字 */
  label: string;
  /** CSS 颜色 */
  color: string;
}

/** 给读屏的数据表：列名与每一行（行标题加各列的文字） */
export interface ChartTable {
  /** 列名：第一列是行标题的列 */
  columns: readonly string[];
  /** 每一行：行标题加其余各列的文字 */
  rows: readonly { header: string; cells: readonly string[] }[];
}

/** 各种图表共有的选项与部件属性 */
export interface ChartFrameParts extends ChartSwatchParts {
  /** 右上角的导出菜单：绘图区存成 PNG 图片、数据表存成 CSV */
  exportable?: boolean;
  /** 导出的文件名（不含扩展名）；不写时用图表的名称（aria-label） */
  exportName?: string;
  /** 图表上方一行（单位与图例）的部件属性 */
  propsHeader?: PartProps<'div'>;
  /** 单位的部件属性 */
  propsUnit?: PartProps<'span'>;
  /** 图例的部件属性 */
  propsLegend?: PartProps<'div', 'role'>;
  /** 图例每一项（按钮）的部件属性 */
  propsLegendItem?: Omit<Partial<ButtonBaseProps>, 'aria-pressed' | 'onClick'>;
  /** 绘图区（SVG 画在这里；加载中、没有数据时是骨架、空状态）的部件属性 */
  propsPlot?: PartProps<'div', 'aria-hidden'>;
  /** 没有数据时绘图区里居中的空状态那一层的部件属性 */
  propsState?: PartProps<'div'>;
  /** 给读屏的数据表的部件属性 */
  propsTable?: PartProps<'table'>;
}

/** 按项算的样式，追加在部件层之后：色块的颜色（隐藏的系列是空心）、绘图区的高度 */
const chartFrameDynamicStyles = css.create({
  swatchColor: (color: string) => ({ backgroundColor: color }),
  swatchHidden: (color: string) => ({
    backgroundColor: 'transparent',
    boxShadow: `inset 0 0 0 ${borderWidths.md} ${color}`,
  }),
  plotHeight: (height: string) => ({ height }),
});

/** 提示框的一行 */
export interface ChartTooltipItem {
  /** 系列或数值的名字 */
  label: string;
  /** 色块的 CSS 颜色；transparent 时不画色块 */
  color: string;
  /** 格式化好的数值 */
  value: string;
}

/** 提示框的内容（从 ChartFrame 取使用方给的 propsTooltipXxx）；各图表用 chartTooltip 生成 */
const ChartTooltipContent = _component(
  ({ title, items }: { title: string; items: readonly ChartTooltipItem[] }) => {
    const parts = useChartTooltipParts();
    const ui = useComponent(chartRecipe, () => ({}));
    return () => {
      const p = parts();
      const s = ui().parts;
      return (
        <div {...mergeAttrs<'div'>(s.tooltipContent, p.propsTooltipContent)}>
          {title && <div {...mergeAttrs<'div'>(s.tooltipTitle, p.propsTooltipTitle)}>{title}</div>}
          {items.map((item) => (
            <div key={item.label} {...mergeAttrs<'div'>(s.tooltipRow, p.propsTooltipRow)}>
              {/* transparent 也画：透明的色块占位，各行的名字对齐 */}
              <span
                {...chartNode<'span'>(
                  s.swatch,
                  [s.swatch.sx, chartFrameDynamicStyles.swatchColor(item.color)],
                  p.propsSwatch,
                )}
              />
              <span {...mergeAttrs<'span'>(s.tooltipLabel, p.propsTooltipLabel)}>{item.label}</span>
              <span {...mergeAttrs<'span'>(s.tooltipValue, p.propsTooltipValue)}>{item.value}</span>
            </div>
          ))}
        </div>
      );
    };
  },
);

/** 提示框的内容：标题（类目、扇区名）+ 每个系列一行；放进 ChartTooltipBox 跟着指针显示 */
export function chartTooltip(title: string, items: readonly ChartTooltipItem[]) {
  return <ChartTooltipContent title={title} items={items} />;
}

/**
 * 图表里数值的文字（提示框、读屏数据表、扇区标签）：按 valueFormat 格式化、带上单位；
 * 没有值时是语言包的 emptyValue。setup 里调用，返回的函数在渲染里用
 */
export function useChartValueText(read: () => { valueFormat?: NumericFormat; unit?: string }) {
  const lang = useLang();
  const format = useFormat();
  return (value: NumericValue | undefined) => {
    if (value === undefined) return lang.emptyValue;
    const { valueFormat, unit } = read();
    return format.number(value, unit ? { ...valueFormat, suffix: unit } : valueFormat);
  };
}

/** ChartFrame 的属性：未声明的属性落到外层 div（role="figure"）上 */
export interface ChartFrameProps
  extends PartProps<'div', 'role' | 'aria-busy'>, ChartFrameParts, ChartTooltipParts {
  /** 单位：显示在左上方 */
  unit?: string;
  /** 第二数值轴的单位：显示在右上方（组合图） */
  unitEnd?: string;
  /** 绘图区的高度 */
  height: number | string;
  /** 图例的各项；空数组时不显示图例 */
  legend: readonly ChartLegendItem[];
  /** 图例里隐藏着的项 */
  hiddenKeys: readonly string[];
  /** 点了图例的一项 */
  onLegendToggle: (key: string) => void;
  /** 加载中：绘图区显示 skeleton，外层带 aria-busy */
  loading: boolean;
  /** 加载中显示的骨架 */
  skeleton: VNodeChild;
  /** 没有数据：绘图区显示空状态，没有数据表 */
  isEmpty: boolean;
  /** 空状态的内容，默认是“暂无数据” */
  empty?: VNodeChild;
  /** 给读屏的数据表 */
  table: ChartTable;
  /** 取得绘图区元素（量大小用，见 usePlotArea）；加载、空状态之后重新出现时是新的元素 */
  plotRef?: (element: HTMLElement | null) => void;
  /** 绘图区里的内容（图表画的 SVG、提示框，漏斗图的横条）；同样对读屏隐藏 */
  plot?: VNodeChild;
  /** 绘图区下面的内容（缩放的滑块、地图的色带） */
  footer?: VNodeChild;
  /** 上方一行右端的操作（地图的缩放按钮），在导出菜单前面 */
  actions?: VNodeChild;
  /** 点了绘图区（下钻）：写了它时指针是手形 */
  onPlotClick?: () => void;
  /** 图里的项能点（手形指针），点击由图自己处理（环形图的扇区、网络图的节点） */
  clickable?: boolean;
}

/*
 * 图表的导出：绘图区的 SVG 存成 PNG 图片，读屏的数据表存成 CSV。ChartFrame 的导出菜单用它，也可以自己调。
 *
 *   await exportChartImage(svg, '月度销售');          // 下载“月度销售.png”
 *   exportChartData(table, format, '月度销售');       // 下载“月度销售.csv”
 *
 * 图片：复制一份 SVG，把每个元素算出来的样式（颜色、线宽、字体，主题的 CSS 变量已经解析）写到它自己身上，
 * 画进两倍大小的 canvas，底色取图表外层的背景色。叠在 SVG 上面的 HTML（提示框）不在图里。
 */

/** 写回到复制品上的样式：画图要用到的这些 */
const INLINED = [
  'fill',
  'fill-opacity',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-opacity',
  'stroke-dasharray',
  'stroke-dashoffset',
  'shape-rendering',
  'stroke-linecap',
  'stroke-linejoin',
  'opacity',
  'visibility',
  'display',
  'font-family',
  'font-size',
  'font-weight',
  'text-anchor',
  'dominant-baseline',
  'paint-order',
] as const;

/** SVG → 带内联样式的 SVG 文字（宽高写成像素） */
export function serializeChartSvg(svg: SVGSVGElement): string {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const sources = [svg, ...svg.querySelectorAll('*')];
  const targets = [clone, ...clone.querySelectorAll('*')];
  sources.forEach((source, index) => {
    const target = targets[index] as SVGElement | undefined;
    if (!target?.style) return;
    const style = getComputedStyle(source);
    for (const property of INLINED)
      target.style.setProperty(property, style.getPropertyValue(property));
  });
  const { width, height } = svg.getBoundingClientRect();
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  return new XMLSerializer().serializeToString(clone);
}

/** 绘图区的 SVG 存成 PNG（两倍分辨率）；background 是底色，默认取 SVG 外层元素的背景色 */
export async function exportChartImage(
  svg: SVGSVGElement,
  name: string,
  background?: string,
): Promise<void> {
  const { width, height } = svg.getBoundingClientRect();
  const blob = await rasterizeSvg(
    serializeChartSvg(svg),
    { width, height },
    {
      background: background ?? backgroundOf(svg),
    },
  );
  downloadFile(`${name}.png`, blob, 'image/png');
}

/** 图表的数据表存成 CSV（表头一行，每行第一格是类目），开头带 BOM */
export function exportChartData(
  table: ChartTable,
  format: ReturnType<typeof useFormat>,
  name: string,
): void {
  const rows = table.rows.map((row) => [row.header, ...row.cells]);
  const columns = table.columns.map((header, index) => ({
    key: String(index),
    header,
    type: 'text' as const,
    value: (row: string[]) => row[index] ?? '',
  }));
  downloadFile(`${name}.csv`, tableToCsv(rows, columns, format), 'text/csv;charset=utf-8');
}

/** 图表的外层结构 */
export const ChartFrame = _component(
  ({
    unit,
    unitEnd,
    height,
    legend,
    hiddenKeys,
    onLegendToggle,
    loading,
    skeleton,
    isEmpty,
    empty,
    table,
    plotRef,
    footer,
    actions,
    plot,
    onPlotClick,
    clickable = false,
    propsHeader,
    propsUnit,
    propsLegend,
    propsLegendItem,
    propsPlot,
    propsState,
    propsTable,
    propsSwatch,
    propsTooltip,
    propsTooltipContent,
    propsTooltipTitle,
    propsTooltipRow,
    propsTooltipLabel,
    propsTooltipValue,
    exportable = false,
    exportName,
    ...rest
  }: ChartFrameProps) => {
    // 提示框画在绘图区里（各图表自己放的 ChartTooltipBox）：部件属性从这里交给它
    provideChartTooltipParts(() => ({
      propsSwatch,
      propsTooltip,
      propsTooltipContent,
      propsTooltipTitle,
      propsTooltipRow,
      propsTooltipLabel,
      propsTooltipValue,
    }));
    const lang = useLang();
    const format = useFormat();
    const ui = useComponent(chartRecipe, () => ({}));
    let plotElement: HTMLElement | null = null;
    const fileName = () => exportName ?? rest['aria-label'] ?? lang.chartExportName;
    /** 导出菜单：图片要绘图区里有 SVG（漏斗图这类直接用 HTML 画的没有） */
    const exportMenu = () => (
      <Menu
        trigger={(props) => (
          <IconButton
            {...props}
            icon={Download}
            variant="ghost"
            tone="neutral"
            size="sm"
            aria-label={lang.chartExport}
          />
        )}
      >
        {/* 绘图区不是 svg 的图（漏斗图）导不出图片：不放一个点了没反应的菜单项 */}
        {plotElement?.querySelector('svg') && (
          <MenuItem
            icon={ImageDown}
            onAction={() => {
              const svg = plotElement?.querySelector('svg');
              if (!svg) return;
              exportChartImage(svg, fileName()).catch((error: unknown) =>
                console.error('图表导出图片失败', error),
              );
            }}
          >
            {lang.chartExportImage}
          </MenuItem>
        )}
        <MenuItem
          icon={FileSpreadsheet}
          onAction={() => exportChartData(table, format, fileName())}
        >
          {lang.chartExportData}
        </MenuItem>
      </Menu>
    );
    return () => {
      const plotHeight = typeof height === 'number' ? `${height}px` : height;
      const s = ui({ clickable: !!(clickable || onPlotClick) }).parts;
      // 加载中、空状态时绘图区点了没有反应：不用手形指针
      const plotPart = loading || isEmpty ? ui().parts.plot : s.plot;
      const plotLayer = {
        ...plotPart,
        sx: [plotPart.sx, chartFrameDynamicStyles.plotHeight(plotHeight)],
      };
      const body = loading ? (
        skeleton
      ) : isEmpty ? (
        <div {...mergeAttrs<'div'>(s.state, propsState)}>
          {empty ?? <Empty size="sm" title={lang.chartEmpty} />}
        </div>
      ) : null;
      return (
        <div
          {...mergeAttrs<'div'>(s.root, rest, {
            role: 'figure',
            'aria-busy': loading || undefined,
          })}
        >
          {(unit || unitEnd || legend.length > 0 || exportable || actions) && (
            <div {...mergeAttrs<'div'>(s.header, propsHeader)}>
              {unit && <span {...mergeAttrs<'span'>(s.unit, propsUnit)}>{unit}</span>}
              {legend.length > 0 && (
                <div {...mergeAttrs<'div'>(s.legend, propsLegend, { role: 'group' })}>
                  {legend.map((item) => {
                    const off = hiddenKeys.includes(item.key);
                    return (
                      <ButtonBase
                        key={item.key}
                        {...mergePartProps<ButtonBaseProps>(
                          { ...ui({ off }).parts.legendItem, ripple: false },
                          propsLegendItem,
                          { 'aria-pressed': !off, onClick: () => onLegendToggle(item.key) },
                        )}
                      >
                        <span
                          {...chartNode<'span'>(
                            s.swatch,
                            [
                              s.swatch.sx,
                              off
                                ? chartFrameDynamicStyles.swatchHidden(item.color)
                                : chartFrameDynamicStyles.swatchColor(item.color),
                            ],
                            propsSwatch,
                          )}
                        />
                        {item.label}
                      </ButtonBase>
                    );
                  })}
                </div>
              )}
              {unitEnd && <span {...mergeAttrs<'span'>(s.unitEnd, propsUnit)}>{unitEnd}</span>}
              {!isEmpty && !loading && hasContent(actions) && (
                <span {...mergeAttrs<'span'>(s.actions)}>{actions}</span>
              )}
              {exportable && !isEmpty && !loading && exportMenu()}
            </div>
          )}
          {/* key 不同：两种状态不复用同一个 div，绘图区重新出现时是新的元素，大小重新量 */}
          {body ? (
            <div key="state" {...mergeAttrs<'div'>(plotLayer, propsPlot)}>
              {body}
            </div>
          ) : (
            <div
              key="plot"
              {...mergeAttrs<'div'>(plotLayer, propsPlot, {
                'aria-hidden': true,
                ref: (element: unknown) => {
                  plotElement = element instanceof HTMLElement ? element : null;
                  plotRef?.(plotElement);
                },
                onClick: onPlotClick,
              })}
            >
              {plot}
            </div>
          )}
          {!body && footer}
          {!isEmpty && (
            <table {...mergeAttrs<'table'>(s.table, propsTable)}>
              <thead>
                <tr>
                  {table.columns.map((column) => (
                    <th key={column} scope="col">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, position) => (
                  <tr key={position}>
                    <th scope="row">{row.header}</th>
                    {row.cells.map((cell, column) => (
                      <td key={column}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      );
    };
  },
);
