/**
 * 勾选类控件（Checkbox、Radio、Switch）共用的样式与结构：
 *
 *   label（Root，整块可点）> span（Control，叠放层）> input（原生，appearance: none 画成方框 / 圆 / 轨道）
 *                                               + 标记（图标或滑块，叠在 input 上，不接收指针）
 *                        > span（Label，文字）
 *
 * 用原生 input：键盘（空格切换、单选组的方向键）、表单提交与重置、label 点击、读屏语义都是浏览器的；
 * 组件只画外观。勾选状态的样式由组件按自己的状态加（样式里不写兄弟选择器）。尺寸用 em。
 * 部件与样式见 choiceRecipe（createUi / Provider 的 components.Choice.styles 按它定制）。
 */
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { SxStyles } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { nextTick } from 'vue';
import { useDefaults } from '../../config/defaults';
import { useRecipe, type PartLayer, type RecipeLayers } from '../../config/styles';
import { focusRingStyles, variantOf } from '../../utils/style/styles';
import { toneFillStyles, type StatusTone } from '../../utils/style/tone-styles';
import { fontSizeStyles, relativeFontSizes, type TextSize } from '../../utils/style/typography';
import { t } from '../../config/theme/tokens';

/** 勾选类控件的外观选项；可以用 createUi / Provider 的 components.Choice.defaults 统一改默认值 */
export interface ChoiceOptions {
  /** 字号档位（方框、圆、开关随之缩放）；不写时继承上下文字号 */
  size?: TextSize;
  /**
   * 选中时的色调（与 Button、Badge 等同一套）
   * @default 'accent'
   */
  tone?: StatusTone;
}

/** 勾选类控件是哪一种：决定 input 画成什么、标记是什么 */
export interface ChoiceKinds {
  /** 复选框：方框与对勾 */
  checkbox: unknown;
  /** 单选：圆与圆点 */
  radio: unknown;
  /** 开关：轨道与滑块 */
  switch: unknown;
}

/**
 * 勾选类控件的状态档位：由组件按自己的状态给，不进默认值；定制时可以对它们写样式：
 * `components.Choice.variants.kind.switch.input`（只改开关的轨道）、`variants.checked.true.input`。
 */
export interface ChoiceStates {
  /** 哪一种控件 */
  kind?: keyof ChoiceKinds;
  /** 已勾选（复选框的部分勾选也算）、已选中、已打开 */
  checked?: boolean;
  /** 校验未通过 */
  invalid?: boolean;
  /** 只读 */
  readonly?: boolean;
  /** 不可用 */
  disabled?: boolean;
  /** 卡片外观 */
  card?: boolean;
  /** 开关的轨道里有文字，宽度随文字 */
  wide?: boolean;
}

/** 悬停时轨道混进一点正文色：亮色里变深、暗色里变亮（同暗色主题实色按钮的悬停调亮） */
const hoverMix = (color: string, amount: number) =>
  `color-mix(in oklab, ${color} ${amount}%, ${t.colors.text})`;

/**
 * 勾选类控件的配方：部件 root（外层 label，整块可点）、control（叠放层）、input（原生 input）、
 * indicator（标记：对勾、圆点、开关滑块）、content / contentText（开关轨道里的文字与它的字号层）、
 * label（文字）、description（文字下方的说明）、end（结束边的内容：价格、标记）、group（复选组、单选组）。
 * 形状（kind）与勾选、出错都是档位（见 ChoiceStates），定制排在它们后面，改得动方框的大小、圆角与勾选后的颜色
 */
export const choiceRecipe = css.recipe({
  name: 'Choice',
  parts: [
    'root',
    'control',
    'input',
    'indicator',
    'content',
    'contentText',
    'label',
    'description',
    'end',
    'group',
  ],
  base: {
    // 控件与文字一行，整块可点；点击区域不小于 24px（WCAG 2.5.8）。
    // 按基线排、控件自己贴顶：整块的基线取文字的，表单里起始边的标签（Field 按基线对齐）与文字对齐，而不是与方框、轨道的底边对齐
    root: {
      display: 'inline-flex',
      alignItems: 'baseline',
      gap: '_sm',
      minHeight: '_sizes.minTarget',
      lineHeight: '_normal',
      color: '_text',
      cursor: 'pointer',
      userSelect: 'none',
    },
    // input 与标记放在同一个网格格子里；与第一行文字垂直居中（行高 1.5em）
    control: {
      display: 'inline-grid',
      placeItems: 'center',
      flexShrink: 0,
      alignSelf: 'flex-start',
      minHeight: '1.5em',
    },
    // 去掉浏览器外观，形状见 kind 档位；焦点环紧贴着（出错时的红色描边排在它后面）。
    // 字体继承外层：浏览器给 input 的是自己的字号（13.333px），方框、轨道的 em 会按它算，和文字、滑块对不上
    input: [
      {
        gridArea: '1 / 1',
        appearance: 'none',
        boxSizing: 'border-box',
        margin: 0,
        font: 'inherit',
        borderWidth: '_sm',
        borderStyle: 'solid',
        borderColor: '_borderStrong',
        backgroundColor: '_surface',
        cursor: 'inherit',
        transition: `background-color ${t.durations.sm} ${t.easings.standard}, border-color ${t.durations.sm} ${t.easings.standard}`,
      },
      focusRingStyles.tight,
    ],
    // 叠在 input 上，点击穿透到 input
    indicator: { gridArea: '1 / 1', pointerEvents: 'none' },
    // 开关轨道里的文字：用 flex 居中（按行内文字排时随外层的行高落在基线上，图标会比轨道中线偏下）
    content: {
      gridArea: '1 / 1',
      justifySelf: 'stretch',
      alignSelf: 'center',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      whiteSpace: 'nowrap',
      pointerEvents: 'none',
    },
    // 字号缩在里层：外层的内边距按开关的字号算，给滑块留的位置才够；用相对字号，随开关的 size 一起缩放
    contentText: {
      display: 'flex',
      alignItems: 'center',
      fontSize: relativeFontSizes.xs,
      fontWeight: '_semibold',
      lineHeight: 1,
    },
    // 有说明时文字在上、说明在下
    label: { minWidth: 0, display: 'grid' },
    // 次要颜色、小一号
    description: { color: '_textMuted', fontSize: relativeFontSizes.xs },
    end: {
      display: 'flex',
      alignItems: 'center',
      gap: '_xs',
      flexShrink: 0,
      marginInlineStart: 'auto',
    },
  },
  variants: {
    // 只读：外观照常（看得清选了什么），只是不像能点
    readonly: { true: { root: { cursor: 'default' } } },
    disabled: { true: { root: { opacity: '_disabled', cursor: 'not-allowed' } } },
    orientation: {
      vertical: { group: { display: 'flex', flexDirection: 'column', gap: '_xs' } },
      // 横排：至少与单行控件一样高、内容竖直居中——和输入框、选择框放在同一排（查询栏、表单）时文字在一条线上
      horizontal: {
        group: {
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: '_lg',
          rowGap: '_xs',
          minHeight: t.sizes.control,
        },
      },
    },
    // 卡片外观：整块是一张带边框的卡片（套餐、配送方式、模板）；组排成栅格（排在 orientation 后面，盖过它的 flex）。
    // 选中时的边框与底色见下面的组合档位（card + checked）
    card: {
      true: {
        root: {
          display: 'flex',
          width: '_full',
          gap: '_sm',
          paddingBlock: '_md',
          paddingInline: '_md',
          borderWidth: '_xs',
          borderStyle: 'solid',
          borderColor: { default: '_border', _hover: '_borderStrong' },
          borderRadius: '_md',
          backgroundColor: '_surface',
          transition: `background-color ${t.durations.sm} ${t.easings.standard}, border-color ${t.durations.sm} ${t.easings.standard}`,
        },
        label: { flexGrow: 1 },
        // 卡片一样高：盖过横排的竖直居中
        group: { display: 'grid', gap: '_sm', alignItems: 'stretch' },
      },
    },
    // 色调经变量传给方框、圆点、轨道（toneFillStyles）；字号不写时继承
    tone: variantOf(toneFillStyles, 'root'),
    size: variantOf(fontSizeStyles, 'root'),
    kind: {
      checkbox: {
        input: { width: '1.125em', height: '1.125em', borderRadius: '_sm' },
        indicator: { width: '0.875em', height: '0.875em', color: 'var(--tone-on-fill)' },
      },
      radio: {
        input: { width: '1.125em', height: '1.125em', borderRadius: '_full' },
        indicator: {
          width: '0.45em',
          height: '0.45em',
          borderRadius: '_full',
          backgroundColor: 'var(--tone-on-fill)',
          transform: 'scale(0)',
          transition: `transform ${t.durations.sm} ${t.easings.standard}`,
        },
      },
      switch: {
        input: {
          width: '2.25em',
          height: '1.25em',
          borderRadius: '_full',
          borderColor: 'transparent',
        },
        // 滑块靠起始边，打开后移到结束边：用逻辑方向的外边距，从右到左排版自动反过来
        indicator: {
          display: 'grid',
          placeItems: 'center',
          justifySelf: 'start',
          width: '0.875em',
          height: '0.875em',
          marginInlineStart: '0.1875em',
          borderRadius: '_full',
          backgroundColor: '_background',
          boxShadow: '_sm',
          transition: `margin-inline-start ${t.durations.sm} ${t.easings.standard}`,
        },
      },
    },
    // 轨道里有文字：宽度随文字（两份文字叠在同一格里，取较宽的，切换时宽度不跳）
    wide: { true: { input: { width: '_full', minWidth: '2.25em' } } },
    // 已勾选：色调的实底色
    checked: {
      true: { input: { borderColor: 'var(--tone-fill)', backgroundColor: 'var(--tone-fill)' } },
    },
    invalid: { true: {} },
  },
  compound: [
    { match: { kind: 'checkbox', checked: false }, indicator: { visibility: 'hidden' } },
    { match: { kind: 'radio', checked: true }, indicator: { transform: 'none' } },
    {
      match: { kind: 'switch', checked: false },
      input: {
        backgroundColor: {
          default: '_borderStrong',
          _hover: hoverMix(t.colors.borderStrong, 85),
        },
      },
    },
    {
      match: { kind: 'switch', checked: true },
      input: { backgroundColor: { default: null, _hover: hoverMix('var(--tone-fill)', 88) } },
      // 移到结束边：百分比相对整条轨道，轨道随文字加宽时同样贴边
      indicator: {
        marginInlineStart: 'calc(100% - 1.0625em)',
        backgroundColor: 'var(--tone-on-fill)',
      },
    },
    // 卡片选中：边框与浅底换成色调色
    {
      match: { card: true, checked: true },
      root: {
        borderColor: 'var(--tone-fill)',
        backgroundColor: `color-mix(in oklab, var(--tone-fill) 8%, ${t.colors.surface})`,
      },
    },
    // 出错排在最后：开关的轨道把描边设成透明，红色描边要盖过它
    { match: { invalid: true }, input: { borderColor: '_danger', outlineColor: '_danger' } },
  ],
  defaults: { tone: 'accent' },
});

/**
 * 开关轨道里开、关两份文字各自的位置：文字在滑块的另一侧，滑块那侧正好让出滑块（0.875em）加边距（0.1875em），
 * 另一侧 0.3125em——一个图标装得进标准的 2.25em 轨道。两份文字在同一次渲染里，不走配方的档位；
 * 元素上带 data-state（checked / unchecked）
 * @internal 组件之间共用，不进入口
 */
export const switchContentStyles = css.create({
  on: {
    paddingInlineStart: '0.3125em',
    paddingInlineEnd: '1.0625em',
    color: 'var(--tone-on-fill)',
  },
  off: { paddingInlineStart: '1.0625em', paddingInlineEnd: '0.3125em', color: '_text' },
  hidden: { visibility: 'hidden' },
});

/** 勾选类控件的部件（createUi / Provider 的 components.Choice.styles 按它定制） */
export type ChoicePart = (typeof choiceRecipe.parts)[number];

/**
 * 卡片外观横排时按宽度分列：每张不窄于 minItemWidth
 * @internal 组件之间共用，不进入口
 */
export const choiceCardDynamicStyles = css.create({
  columns: (minItemWidth: string) => ({
    gridTemplateColumns: `repeat(auto-fill, minmax(min(${minItemWidth}, 100%), 1fr))`,
  }),
});

/** 合并后的外观：tone 总有值，size 不写时继承字号 */
export type ChoiceAppearance = Pick<ChoiceOptions, 'size'> &
  Required<Pick<ChoiceOptions, 'tone'>> & {
    /** 勾选类控件的配方，带上 createUi / Provider 里 components.Choice.styles 的定制 */
    recipe: RecipeLayers<ChoicePart>;
  };

/** 勾选类控件的外观：显式写的 > createUi / Provider 的 components.Choice.defaults > 默认。在 setup 里调用，返回的函数在渲染时调用 */
export function useChoiceAppearance(read: () => ChoiceOptions): () => ChoiceAppearance {
  const recipe = useRecipe(choiceRecipe);
  const appearance = useDefaults('Choice', read, { tone: 'accent' });
  return () => ({ ...appearance(), recipe });
}

/** 各部件交给 mergeAttrs / mergeProps 的默认层：样式与部件标记（data-scope="choice"） */
export type ChoiceParts = {
  readonly [Part in ChoicePart]: Omit<PartLayer, 'sx'> & { readonly sx: SxStyles };
};

/** 外观与状态 → 各部件的默认层（配方里有色调、字号、形状与状态） */
export function choiceParts(
  { size, tone, recipe }: ChoiceAppearance,
  states: ChoiceStates & Required<Pick<ChoiceStates, 'kind'>>,
): ChoiceParts {
  return recipe({
    card: false,
    checked: false,
    invalid: false,
    wide: false,
    ...states,
    tone,
    size,
  });
}

const ARROW_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/**
 * 只读的原生勾选框要拦住的事件：点击（空格键也是点击）不改勾选，单选组的方向键不换选中项。
 * 原生 checkbox 没有 readonly 属性；这样焦点照常能到，读屏经 aria-readonly 念“只读”，值也照常随表单提交
 */
export const readonlyChoiceHandlers = {
  onClick: (event: Event) => event.preventDefault(),
  onKeydown: (event: KeyboardEvent) => {
    if (ARROW_KEYS.has(event.key)) event.preventDefault();
  },
};

/**
 * 受控的勾选：改值之后，父级没接受（或改成了别的值）时把原生 input 的 checked 改回去。
 * 浏览器在点击时已经改了 checked（单选还取消了同组原来选中的那个），而 Vue 比较的是 prop：
 * 父级的值没变就不会去动 DOM，界面和值就对不上了（切换要等接口的开关、只能选几项的复选框）
 */
export function syncChecked(
  inputs: readonly HTMLInputElement[],
  isChecked: (input: HTMLInputElement) => boolean,
): void {
  void nextTick(() => {
    for (const input of inputs) {
      const checked = isChecked(input);
      if (input.checked !== checked) input.checked = checked;
    }
  });
}

/** 复选组、单选组的排列方向 */
export interface ChoiceOrientations {
  /** 竖排（默认） */
  vertical: unknown;
  /** 横排，放不下时换行 */
  horizontal: unknown;
}
