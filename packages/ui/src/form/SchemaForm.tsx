/**
 * 按 schema 生成的表单：useForm 的 zod schema 推出每个字段的标签与控件（schema-fields.ts），
 * 校验、必填标记、长度与范围照旧由 useForm 与字段约束负责。参考 AutoForm、Formily 的 schema 驱动，只做 zod 能表达的部分。
 *
 *   const form = useForm({ schema, initial: emptyValues(schema), onSubmit: (values) => api.apply(values) });
 *   <SchemaForm controller={form} columns={2} submitText="提交申请" />
 *   <SchemaForm controller={form} fields={{ region: () => <Cascader options={regions} /> }} />   换掉一个字段的控件
 *
 *   <Form controller={form}>                                        只生成一部分，其余手写
 *     <SchemaFields controller={form} pick={['company', 'contact']} columns={2} />
 *     <form.Field name="region" label="地区"><Cascader options={regions} /></form.Field>
 *   </Form>
 *
 * 布局：没分组的字段在最前面一组，meta 的 group 相同的放进一个 FormSection（组名是标题）；columns 是最多几栏，
 * 窄时自动减少，meta 的 span 跨栏。嵌套的对象是一个 FormSection，对象的数组是可增删的行。
 * SchemaForm 在字段前面放错误汇总（FormErrorSummary），最后一行是重置与提交按钮，children 在这一行的起始边（提交结果、说明）。
 *
 * 查询栏的条件也能用同一份描述：schemaFilters 给出一组 Field（值读写传进来的对象，不经 useForm），放进 FilterBar、
 * QueryTable 的 filters；高级筛选的字段用 schemaConditionFields。
 *
 *   <QueryTable filters={(draft) => schemaFilters(orderFilters, draft, { pick: ['keyword', 'status'] })} … />
 *
 * 部件见 schemaFormRecipe（createUi / Provider 的 components.SchemaForm 按它定制，SchemaFields、SchemaForm 共用）；
 * 每一组是 FormSection，用 propsSection 改。
 */
import { Plus, Trash2 } from '@lucide/icons';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { tabbable } from 'tabbable';
import { nextTick, type VNode, type VNodeChild } from 'vue';
import type { $ZodType } from 'zod/v4/core';
import { Button, type ButtonProps } from '../base/Button';
import { IconButton, type IconButtonProps } from '../base/IconButton';
import { useConfig, useLang } from '../config/context';
import { DatePicker } from '../date/DatePicker';
import { Checkbox, CheckboxGroup } from '../input/choice/Checkbox';
import { NumberField } from '../input/text/NumberField';
import { RadioGroup } from '../input/choice/Radio';
import { Select } from '../input/select/Select';
import { Switch } from '../input/choice/Switch';
import { PeoplePicker } from '../input/people/PeoplePicker';
import { Textarea } from '../input/text/Textarea';
import { Upload } from '../input/media/Upload';
import { TextField } from '../input/text/TextField';
import { GridItem, type GridItemProps } from '../layout/Grid';
import { Tab, TabList, TabPanel, Tabs } from '../navigation/Tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableFoot,
  TableHead,
  TableHeaderCell,
  TableRow,
  type TableProps,
} from '../table/Table';
import { VisuallyHidden } from '../base/VisuallyHidden';
import { cloneValue } from '../utils/data/clone';
import { mergeAttrs, mergePartProps, type PartProps } from '../utils/props';
import { focusAfterRemoval } from '../utils/dom/focus';
import { Field } from './Field';
import { FieldLayoutContext } from './field-layout';
import { Form, type FormProps } from './Form';
import { FormErrorSummary } from './FormErrorSummary';
import { FormSection, type FormSectionProps } from './FormSection';
import {
  columnTotal,
  pickFields,
  schemaFields,
  type FormSources,
  type SchemaControls,
  type SchemaField,
} from './schema-fields';
import type { FieldArray, FieldPath, FormController } from './useForm';
import { useComponent } from '../config/components';
import { relativeFontSizes, textPresetStyles } from '../utils/style/typography';

/** 换掉字段的控件：按字段路径给出渲染函数，返回的控件放进字段（标签、错误）里，自动绑定值 */
export type SchemaFieldRenderers<Values extends object> = {
  [P in FieldPath<Values>]?: (field: SchemaField) => VNodeChild;
};

/** SchemaFields 的属性 */
export interface SchemaFieldsProps<Values extends object> {
  /** useForm 的返回值（要有 schema） */
  controller: FormController<Values>;
  /** 数据来源（字典与远程选项、人员、上传）：合并在 createUi 的 formSources 之上，同名的以这里为准 */
  sources?: FormSources;
  /** 只生成这些顶层字段，按这里的顺序 */
  pick?: readonly (keyof Values & string)[];
  /** 不生成这些顶层字段 */
  omit?: readonly (keyof Values & string)[];
  /** 换掉某些字段的控件 */
  fields?: SchemaFieldRenderers<Values>;
  /**
   * 最多几栏（每组各自），容器窄时自动减少
   * @default 1
   */
  columns?: number;
  /** 每一组（FormSection）的部件属性 */
  propsSection?: Omit<Partial<FormSectionProps>, 'description' | 'extra' | 'title'>;
  /** 数组字段“加一行”按钮的部件属性 */
  propsAddRow?: Partial<ButtonProps>;
  /** 数组字段每一行“删除”按钮的部件属性 */
  propsRemoveRow?: Partial<IconButtonProps>;
  /** 数组字段（列表、表格）占整行的那一格的部件属性 */
  propsRows?: Partial<GridItemProps>;
  /** 数组字段按列表画时各行外面那一层的部件属性 */
  propsList?: PartProps<'div'>;
  /** 列表里一行的部件属性 */
  propsRow?: PartProps<'div'>;
  /** 列表里一行的字段那一块的部件属性 */
  propsRowFields?: PartProps<'div'>;
  /** 数组字段按表格画时表格的部件属性 */
  propsTable?: Partial<Omit<TableProps, 'aria-label'>>;
  /** 分标签页时每一页内容的部件属性 */
  propsTabPanel?: PartProps<'div'>;
}

/** SchemaForm 的属性：SchemaFields 的全部，加上表单与按钮 */
export interface SchemaFormProps<Values extends object> extends SchemaFieldsProps<Values> {
  /** 按钮行起始边（放 children 的地方）的部件属性 */
  propsActionsStart?: PartProps<'div', 'aria-live'>;
  /** 提交按钮的文字，默认取文案（“提交”） */
  submitText?: VNodeChild;
  /** 显示重置按钮（type="reset"，回到初始值），默认 true */
  resettable?: boolean;
  /** 表单（Form）的部件属性：标签的位置、宽度等 */
  propsForm?: Partial<FormProps>;
  /** 按钮那一行的部件属性 */
  propsActions?: PartProps<'div'>;
  /** 提交按钮的部件属性 */
  propsSubmit?: Omit<Partial<ButtonProps>, 'loading' | 'type'>;
  /** 重置按钮的部件属性 */
  propsReset?: Omit<Partial<ButtonProps>, 'type'>;
  /** 按钮那一行起始边的内容：提交结果、说明 */
  children?: VNodeChild;
}

/**
 * 按 schema 生成的表单的配方（SchemaFields、SchemaForm 共用）：部件 form、actions（按钮那一行）、
 * actionsStart（按钮行起始边）、rows（数组字段占整行的那一格）、addRow、list、row、rowFields、
 * removeRow（删除一行的按钮，列表与明细表共用）、table（明细表）、tableCell、tableActions、tableTotal（合计）、
 * tabPanel（分标签页时一页的内容）；SchemaForm 的 reset、submit 是按钮行里的重置、提交
 */
export const schemaFormRecipe = css.recipe({
  name: 'SchemaForm',
  parts: [
    'form',
    'actions',
    'actionsStart',
    'rows',
    'addRow',
    'list',
    'row',
    'rowFields',
    'removeRow',
    'reset',
    'submit',
    'table',
    'tableCell',
    'tableActions',
    'tableTotal',
    'tabPanel',
  ],
  base: {
    form: { display: 'flex', flexDirection: 'column', gap: '_lg' },
    actions: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '_sm' },
    actionsStart: { flexGrow: 1, minWidth: 0, color: '_textMuted', fontSize: relativeFontSizes.sm },
    rows: {},
    addRow: {},
    table: {},
    list: { display: 'flex', flexDirection: 'column', gap: '_md' },
    row: { display: 'flex', alignItems: 'flex-start', gap: '_sm' },
    rowFields: { flexGrow: 1, minWidth: 0 },
    // 页签里的几组：同表单本身的间距
    tabPanel: { display: 'flex', flexDirection: 'column', gap: '_lg', paddingBlockStart: '_md' },
    // 明细表：每格放一个控件，列至少能放下输入框；合计右对齐、等宽数字
    tableCell: { minWidth: '8em', verticalAlign: 'top' },
    tableActions: { width: '1%', verticalAlign: 'top' },
    tableTotal: [textPresetStyles.figure],
  },
});

/** 列表里的删除按钮与第一行输入框对齐：让开标签的高度（明细表里没有标签，不要）；在部件样式前面，定制的盖得住 */
const schemaFormLayout = css.create({ listRemove: { marginBlockStart: '1.75em' } });

/** 按 schema 生成的表单的部件（createUi / Provider 的 components.SchemaForm.styles 按它定制） */
export type SchemaFormPart = (typeof schemaFormRecipe.parts)[number];

/**
 * 按字段的描述选控件。extra 是额外的属性：表单里不给（Field 自动绑定值），查询栏里给值的读写与 clearable
 */
function controlOf(
  field: SchemaField,
  extra: Record<string, unknown> = {},
  sources: FormSources = {},
): VNodeChild {
  // 选项来自登记的来源：固定的列表直接当 items，函数是远程搜索
  const source = field.source === undefined ? undefined : sources.options?.[field.source];
  const remote = typeof source === 'function' ? { searchable: true, load: source } : {};
  const options = (Array.isArray(source) ? source : undefined) ?? field.options ?? [];
  switch (field.control) {
    case 'people':
      if (!sources.people)
        throw new Error(`字段 ${field.key} 是人员控件，要在 createUi 的 formSources 里给 people`);
      return <PeoplePicker source={sources.people} placeholder={field.placeholder} {...extra} />;
    case 'file':
      return <Upload multiple {...(sources.upload ? { upload: sources.upload } : {})} {...extra} />;
    case 'textarea':
      return <Textarea placeholder={field.placeholder} rows={3} {...extra} />;
    case 'number':
      return (
        <NumberField
          placeholder={field.placeholder}
          suffix={field.unit}
          {...(field.valueType ? { valueType: field.valueType } : {})}
          {...extra}
        />
      );
    case 'switch':
      return <Switch {...extra} />;
    case 'checkbox':
      // 单个复选框的文字就是标签（字段的标签只给读屏，见 item）
      return <Checkbox {...extra}>{field.label}</Checkbox>;
    case 'select':
      return <Select items={options} placeholder={field.placeholder} {...remote} {...extra} />;
    case 'radio':
      return <RadioGroup items={options} orientation="horizontal" {...extra} />;
    case 'multiselect':
      return (
        <Select
          items={options}
          selectionMode="multiple"
          placeholder={field.placeholder}
          {...remote}
          {...extra}
        />
      );
    case 'checkboxes':
      return <CheckboxGroup items={options} orientation="horizontal" {...extra} />;
    case 'date':
      return <DatePicker {...extra} />;
    case 'datetime':
      return <DatePicker granularity="minute" {...extra} />;
    default:
      return <TextField placeholder={field.placeholder} {...extra} />;
  }
}

/** 查询栏里能清空的控件 */
const CLEARABLE = new Set<keyof SchemaControls>(['text', 'select', 'multiselect']);

/** schemaFilters 的选项 */
export interface SchemaFilterOptions<Values extends object> {
  /** 只要这些字段，按这里的顺序（常用的放 filters，其余的放 moreFilters） */
  pick?: readonly (keyof Values & string)[];
  /** 不要这些字段 */
  omit?: readonly (keyof Values & string)[];
  /** 换掉某些字段的控件：自己绑定值（_value={values.region}） */
  fields?: { [K in keyof Values & string]?: (field: SchemaField) => VNodeChild };
  /** 数据来源（字典与远程选项）：meta 写了 source 的字段从这里取 */
  sources?: FormSources;
}

/**
 * 按 schema 给出查询栏的一组条件（Field 加控件）：值读写 values（QueryTable 的 draft、自己的 reactive），
 * 文字与选择可以清空。嵌套的对象与列表不生成
 */
export function schemaFilters<Values extends object>(
  schema: $ZodType<unknown, Values>,
  values: Values,
  { pick, omit, fields: renderers, sources }: SchemaFilterOptions<Values> = {},
): VNode[] {
  const record = values as Record<string, unknown>;
  const custom = renderers as Partial<Record<string, (field: SchemaField) => VNodeChild>>;
  return pickFields(schemaFields(schema), pick, omit)
    .filter(
      (field) =>
        field.control !== 'object' &&
        field.control !== 'list' &&
        field.control !== 'table' &&
        field.control !== 'people' &&
        field.control !== 'file',
    )
    .map((field) => {
      const prop =
        field.control === 'switch' || field.control === 'checkbox' ? '_checked' : '_value';
      const extra = {
        [prop]: record[field.key],
        [`onUpdate:${prop}`]: (value: unknown) => (record[field.key] = value),
        ...(CLEARABLE.has(field.control) ? { clearable: true } : {}),
      };
      return (
        <Field
          key={field.key}
          label={field.label}
          labelHidden={field.control === 'checkbox'}
          description={field.description}
        >
          {custom?.[field.key]?.(field) ?? controlOf(field, extra, sources)}
        </Field>
      );
    });
}

/** 字段按 group 分成几组：没分组的在最前面，组按第一次出现的先后 */
function groupsOf(fields: readonly SchemaField[]): [string | undefined, SchemaField[]][] {
  const groups = new Map<string | undefined, SchemaField[]>([[undefined, []]]);
  for (const field of fields) groups.set(field.group, [...(groups.get(field.group) ?? []), field]);
  return [...groups].filter(([, list]) => list.length > 0);
}

/** 按 schema 生成字段（放在 Form 里） */
export const SchemaFields = _component(
  <Values extends object>({
    controller,
    pick,
    omit,
    fields: renderers,
    columns = 1,
    propsSection,
    propsAddRow,
    propsRemoveRow,
    propsRows,
    propsList,
    propsRow,
    propsRowFields,
    propsTable,
    propsTabPanel,
    sources,
  }: SchemaFieldsProps<Values>) => {
    const lang = useLang();
    const config = useConfig();
    const ui = useComponent(schemaFormRecipe, () => ({}));
    // 所在的 Form、FormSection 整组只读或不可用时，列表与表格也不能增删行（里面的控件已经跟着只读）
    const layout = FieldLayoutContext.inject(null);
    const locked = () => !!layout?.readonly || !!layout?.disabled;
    /** 登记的来源加上这里给的 */
    const merged = (): FormSources => {
      const base = config.formSources ?? {};
      return {
        ...base,
        ...sources,
        options: { ...base.options, ...sources?.options },
      };
    };
    const custom = () => renderers as Partial<Record<string, (field: SchemaField) => VNodeChild>>;

    /** 一组字段：标题是组名或对象的标签 */
    function section(
      key: string,
      list: readonly SchemaField[],
      prefix: string,
      head: Partial<FormSectionProps> = {},
    ) {
      return (
        <FormSection
          key={key}
          {...mergePartProps<FormSectionProps>({ columns }, propsSection, head)}
        >
          {list.map((field) => item(field, prefix))}
        </FormSection>
      );
    }

    /** 一行（rows 的一组字段、table 的一个 tr）与它所在的明细 */
    const ROW = 'tbody > tr, [data-scope="schema-form"][data-part="row"]';
    const rowsOf = (element: Element | null) =>
      element?.closest<HTMLElement>('[data-scope="schema-form"][data-part="rows"]');

    /** 添加一行：焦点到新行的第一个控件上，接着就能填 */
    function appendRow(event: MouseEvent, array: FieldArray<unknown>, blank: object) {
      const rows = rowsOf(event.currentTarget as Element);
      array.append(cloneValue(blank));
      void nextTick(() => {
        const added = [...(rows?.querySelectorAll<HTMLElement>(ROW) ?? [])].filter(
          (row) => rowsOf(row) === rows,
        );
        const last = added.at(-1);
        if (last) tabbable(last)[0]?.focus();
      });
    }

    /** 删掉一行：焦点到相邻的行，没有行了到“添加”按钮（不然焦点掉回页面开头） */
    function removeRow(event: MouseEvent, array: FieldArray<unknown>, index: number) {
      const row = (event.currentTarget as Element).closest<HTMLElement>(ROW);
      if (row)
        focusAfterRemoval(
          row,
          rowsOf(row)?.querySelector<HTMLElement>('[data-scope="schema-form"][data-part="addRow"]'),
        );
      array.remove(index);
    }

    /** 对象的数组：每一行是一组字段加删除按钮，标题旁是添加按钮；只读时不能增删行 */
    function rows(field: SchemaField, path: string, readonly: boolean) {
      const s = ui().parts;
      const array = controller.array(path as never) as FieldArray<unknown>;
      const children = field.fields ?? [];
      const blank = Object.fromEntries(children.map((child) => [child.key, child.empty]));
      return (
        <GridItem
          key={path}
          {...mergePartProps<GridItemProps>({ span: 'full', ...s.rows }, propsRows)}
        >
          <FormSection
            {...mergePartProps<FormSectionProps>({}, propsSection, {
              title: field.label,
              description: field.description,
              extra: readonly ? undefined : (
                <Button
                  {...mergePartProps<ButtonProps>(
                    { size: 'sm', variant: 'soft', icon: Plus, ...s.addRow },
                    propsAddRow,
                    { onClick: (event: MouseEvent) => appendRow(event, array, blank) },
                  )}
                >
                  {lang.formAddRow(field.label)}
                </Button>
              ),
            })}
          >
            <GridItem span="full">
              <div {...mergeAttrs<'div'>(s.list, propsList)}>
                {array.items.map((_, index) => (
                  <div key={array.keys[index]} {...mergeAttrs<'div'>(s.row, propsRow)}>
                    <div {...mergeAttrs<'div'>(s.rowFields, propsRowFields)}>
                      {section(`${path}.${index}`, children, `${path}.${index}.`)}
                    </div>
                    {!readonly && (
                      <IconButton
                        {...mergePartProps<IconButtonProps>(
                          {
                            icon: Trash2,
                            variant: 'ghost',
                            tone: 'danger',
                            'aria-label': lang.formRemoveRow(field.label, index + 1),
                            ...s.removeRow,
                            sx: [schemaFormLayout.listRemove, s.removeRow.sx],
                          },
                          propsRemoveRow,
                          { onClick: (event: MouseEvent) => removeRow(event, array, index) },
                        )}
                      />
                    )}
                  </div>
                ))}
              </div>
            </GridItem>
          </FormSection>
        </GridItem>
      );
    }

    /**
     * 明细表：一行一条、一列一个字段（格子里是去掉标签的控件，标签留给读屏），行末是删除按钮，标题旁是添加按钮；
     * 列写了 total 时表底是合计行。整列都不显示（权限、条件）时不出这一列；只读时不能增删行
     */
    function table(field: SchemaField, path: string, readonly: boolean) {
      const s = ui().parts;
      const array = controller.array(path as never) as FieldArray<Record<string, unknown>>;
      const children = field.fields ?? [];
      const blank = Object.fromEntries(children.map((child) => [child.key, child.empty]));
      const columns = children.filter(
        (child) =>
          array.items.length === 0 ||
          array.items.some(
            (_, index) => controller.fieldState(`${path}.${index}.${child.key}`).visible,
          ),
      );
      const totals = columns.some((child) => child.total === 'sum');
      const cell = (child: SchemaField, index: number) => {
        const cellPath = `${path}.${index}.${child.key}`;
        const state = controller.fieldState(cellPath);
        return (
          <TableCell key={child.key} {...s.tableCell}>
            {state.visible && (
              <Field
                name={cellPath}
                label={`${child.label}（${lang.formRowLabel(field.label, index + 1)}）`}
                labelHidden
                {...(state.readonly ? { readonly: true } : {})}
                {...(state.required ? { required: true } : {})}
              >
                {custom()?.[`${path}.${child.key}`]?.(child) ?? controlOf(child, {}, merged())}
              </Field>
            )}
          </TableCell>
        );
      };
      return (
        <GridItem
          key={path}
          {...mergePartProps<GridItemProps>({ span: 'full', ...s.rows }, propsRows)}
        >
          <FormSection
            {...mergePartProps<FormSectionProps>({}, propsSection, {
              title: field.label,
              description: field.description,
              extra: readonly ? undefined : (
                <Button
                  {...mergePartProps<ButtonProps>(
                    { size: 'sm', variant: 'soft', icon: Plus, ...s.addRow },
                    propsAddRow,
                    { onClick: (event: MouseEvent) => appendRow(event, array, blank) },
                  )}
                >
                  {lang.formAddRow(field.label)}
                </Button>
              ),
            })}
          >
            <GridItem span="full">
              <Table
                {...mergePartProps<TableProps>(s.table, propsTable, { 'aria-label': field.label })}
              >
                <TableHead>
                  <TableRow>
                    {columns.map((child) => (
                      <TableHeaderCell key={child.key} align={child.total ? 'end' : undefined}>
                        {child.label}
                      </TableHeaderCell>
                    ))}
                    {!readonly && (
                      <TableHeaderCell {...s.tableActions}>
                        <VisuallyHidden>{lang.formRowActions}</VisuallyHidden>
                      </TableHeaderCell>
                    )}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {array.items.length === 0 ? (
                    <TableRow>
                      <TableCell colspan={columns.length + (readonly ? 0 : 1)}>
                        {lang.tableEmpty}
                      </TableCell>
                    </TableRow>
                  ) : (
                    array.items.map((_, index) => (
                      <TableRow key={array.keys[index]}>
                        {columns.map((child) => cell(child, index))}
                        {!readonly && (
                          <TableCell {...s.tableActions}>
                            <IconButton
                              {...mergePartProps<IconButtonProps>(
                                {
                                  ...s.removeRow,
                                  icon: Trash2,
                                  variant: 'ghost',
                                  tone: 'danger',
                                  'aria-label': lang.formRemoveRow(field.label, index + 1),
                                },
                                propsRemoveRow,
                                { onClick: (event: MouseEvent) => removeRow(event, array, index) },
                              )}
                            />
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  )}
                </TableBody>
                {totals && array.items.length > 0 && (
                  <TableFoot>
                    <TableRow>
                      {columns.map((child, i) => {
                        const sum = columnTotal(child, array.items);
                        return (
                          <TableCell
                            key={child.key}
                            align={child.total ? 'end' : undefined}
                            {...s.tableTotal}
                          >
                            {sum !== undefined ? sum : i === 0 ? lang.tableSummary : null}
                          </TableCell>
                        );
                      })}
                      {!readonly && <TableCell />}
                    </TableRow>
                  </TableFoot>
                )}
              </Table>
            </GridItem>
          </FormSection>
        </GridItem>
      );
    }

    /** 一个字段：嵌套对象是一组，列表是可增删的行，其余是 Field 里放控件；按权限与条件不显示、只读、必填 */
    function item(field: SchemaField, prefix: string): VNodeChild {
      const path = `${prefix}${field.key}`;
      const state = controller.fieldState(path);
      if (!state.visible) return null;
      if (field.control === 'list') return rows(field, path, state.readonly || locked());
      if (field.control === 'table') return table(field, path, state.readonly || locked());
      if (field.control === 'object') {
        return (
          <GridItem key={path} span="full">
            {section(path, field.fields ?? [], `${path}.`, {
              title: field.label,
              description: field.description,
            })}
          </GridItem>
        );
      }
      const control = custom()?.[path]?.(field) ?? controlOf(field, {}, merged());
      const node = (
        <Field
          key={path}
          name={path}
          label={field.label}
          labelHidden={field.control === 'checkbox'}
          description={field.description}
          {...(state.readonly ? { readonly: true } : {})}
          {...(state.required ? { required: true } : {})}
        >
          {control}
        </Field>
      );
      return field.span ? (
        <GridItem key={path} span={field.span}>
          {node}
        </GridItem>
      ) : (
        node
      );
    }

    /** 字段按分组排成几组 */
    const grouped = (list: readonly SchemaField[], key: string) =>
      groupsOf(list).map(([group, members]) =>
        section(`${key}${group ?? ''}`, members, '', group === undefined ? {} : { title: group }),
      );

    const fieldsNow = () =>
      pickFields(controller.schema ? schemaFields(controller.schema) : [], pick, omit);
    /** 页签，按第一次出现的先后 */
    const tabsOf = (list: readonly SchemaField[]) => [
      ...new Set(list.flatMap((field) => (field.tab ? [field.tab] : []))),
    ];
    // 当前页签；提交没通过时 Form 聚焦出错的控件，它在别的页签里时那一页自己切过来（TabPanel 听 beforematch）
    let tab = _state(tabsOf(fieldsNow())[0] ?? '');

    return () => {
      const list = fieldsNow();
      const tabs = tabsOf(list);
      if (tabs.length === 0) return grouped(list, '');
      return [
        ...grouped(
          list.filter((field) => !field.tab),
          '',
        ),
        <Tabs key="tabs" _value={tab}>
          <TabList aria-label={lang.formTabs}>
            {tabs.map((name) => (
              <Tab key={name} value={name}>
                {name}
              </Tab>
            ))}
          </TabList>
          {tabs.map((name) => (
            <TabPanel key={name} value={name}>
              <div {...mergeAttrs<'div'>(ui().parts.tabPanel, propsTabPanel)}>
                {grouped(
                  list.filter((field) => field.tab === name),
                  `${name}:`,
                )}
              </div>
            </TabPanel>
          ))}
        </Tabs>,
      ];
    };
  },
);

/** 按 schema 生成的整份表单：错误汇总、字段、提交与重置按钮 */
export const SchemaForm = _component(
  <Values extends object>({
    controller,
    submitText,
    resettable = true,
    propsForm,
    propsActions,
    propsSubmit,
    propsReset,
    children,
    propsActionsStart,
    ...fields
  }: SchemaFormProps<Values>) => {
    const lang = useLang();
    const ui = useComponent(schemaFormRecipe, () => ({}));
    return () => {
      const s = ui().parts;
      return (
        <Form {...mergePartProps<FormProps>({ controller, ...s.form }, propsForm)}>
          <FormErrorSummary />
          <SchemaFields controller={controller} {...fields} />
          <div {...mergeAttrs<'div'>(s.actions, propsActions)}>
            <div
              {...mergeAttrs<'div'>(s.actionsStart, propsActionsStart, { 'aria-live': 'polite' })}
            >
              {children}
            </div>
            {resettable && (
              <Button
                {...mergePartProps<ButtonProps>(
                  { ...s.reset, variant: 'soft', tone: 'neutral' },
                  propsReset,
                  { type: 'reset' },
                )}
              >
                {lang.formReset}
              </Button>
            )}
            <Button
              {...mergePartProps<ButtonProps>(s.submit, propsSubmit, {
                type: 'submit',
                loading: controller.submitting,
              })}
            >
              {submitText ?? lang.formSubmit}
            </Button>
          </div>
        </Form>
      );
    };
  },
);
