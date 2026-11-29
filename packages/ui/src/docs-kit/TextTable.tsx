/**
 * 文字表格：说明文档里的对照表，表头和单元格都是文字，反引号里的是行内代码（CodeText）。
 * 按列定义、要排序或合并单元格的表格用 ColumnTable、DataTable。
 *
 *   <TextTable head={['方法', '含义']} rows={[['`has(值)`', '含有这个值']]} />
 *
 * 第一列通常是名字，默认不折行。手机宽度放不下时横向滚动，不把列压得只剩几个字。外观属性同 Table。
 * 部件见 textTableRecipe；外层是 Table、每格是 TableCell。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { CodeText } from '../base/CodeText';
import { useComponent } from '../config/components';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  type TableProps,
} from '../table/Table';

/** 未声明的属性落到 Table 上 */
export interface TextTableProps extends TableProps {
  /** 表头 */
  head: readonly string[];
  /** 各行：每格一段文字 */
  rows: readonly (readonly string[])[];
  /**
   * 第一列不折行
   * @default true
   */
  nowrapFirst?: boolean;
}

/**
 * 文字表格的配方：部件 cell（每格，是 TableCell，只给它样式）；档位 nowrap：第一列不折行。
 * 表格本身的外观跟着 components.Table
 */
export const textTableRecipe = css.recipe({
  name: 'TextTable',
  parts: ['cell'],
  base: { cell: {} },
  variants: { nowrap: { true: { cell: { whiteSpace: 'nowrap' } }, false: {} } },
});

/** 文字表格的部件（createUi / Provider 的 components.TextTable.styles 按它定制） */
export type TextTablePart = (typeof textTableRecipe.parts)[number];

/** 每列至少留多宽（rem）：表格的最小宽度按列数算 */
const COLUMN_MIN_REM = 8;

/** 文字表格 */
export const TextTable = _component(
  ({ head, rows, nowrapFirst = true, ...rest }: TextTableProps) => {
    const ui = useComponent(textTableRecipe, () => ({}));
    return () => {
      const cellSx = ui().parts.cell.sx;
      const firstSx = ui({ nowrap: nowrapFirst }).parts.cell.sx;
      return (
        <Table style={{ minWidth: `${head.length * COLUMN_MIN_REM}rem` }} {...rest}>
          <TableHead>
            <TableRow>
              {head.map((cell) => (
                <TableHeaderCell key={cell}>{cell}</TableHeaderCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.join('|')}>
                {row.map((cell, index) => (
                  <TableCell key={index} sx={index === 0 ? firstSx : cellSx}>
                    <CodeText text={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      );
    };
  },
);
