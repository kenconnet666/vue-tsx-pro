/**
 * 跳页：分页的配套组件，“跳至 [  ] 页”，回车或失焦后跳过去（夹在 1–pageCount），输入框随后清空。
 *
 *   <PageJump _page={page} pageCount={32} />
 *
 * 基于 NumberField：未声明的属性落到外层 div 上；输入框用 propsInput。读屏念输入框的名称（语言包的“跳到第几页”），
 * 前后的“跳至”“页”只是视觉上的提示。部件：Root（div）、Before、Input（NumberField）、After。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { watch } from 'vue';
import { useLang } from '../config/context';
import { NumberField, type NumberFieldProps } from '../input/text/NumberField';
import { clamp } from '../utils/data/number';
import { mergeAttrs, mergePartProps, type PartProps } from '../utils/props';
import { fontSizeStyles, type TextSize } from '../utils/style/typography';
import { variantOf } from '../utils/style/styles';
import { useComponent } from '../config/components';

/** PageJump 的选项：可以在 createUi / Provider 的 components.PageJump.defaults 里统一设置 */
export interface PageJumpOptions {
  /**
   * 字号档位（同分页）
   * @default 'sm'
   */
  size?: TextSize;
}

/** 未声明的属性落到外层 div 上 */
export interface PageJumpProps extends PartProps<'div'>, PageJumpOptions {
  /** 当前页：父级写 _page={page}，跳页时写回 */
  _page?: number;
  /** 总页数：输入的页码夹在 1–pageCount */
  pageCount: number;
  /** 输入框前文字的部件属性 */
  propsBefore?: PartProps<'span'>;
  /** 输入框（NumberField）的部件属性 */
  propsInput?: Partial<NumberFieldProps>;
  /** 输入框后文字的部件属性 */
  propsAfter?: PartProps<'span'>;
}

/** 跳页的配方：部件 root、input（输入框的外壳）、text（前后的文字）；档位：字号 */
export const pageJumpRecipe = css.recipe({
  name: 'PageJump',
  parts: ['root', 'input', 'text'],
  base: {
    root: { display: 'inline-flex', alignItems: 'center', gap: '_sm' },
    input: { width: '4.5em' },
    text: { color: '_textMuted', whiteSpace: 'nowrap' },
  },
  variants: { size: variantOf(fontSizeStyles, 'root') },
});

/** 跳页的部件（createUi / Provider 的 components.PageJump.styles 按它定制） */
export type PageJumpPart = (typeof pageJumpRecipe.parts)[number];

/** 跳页：输入页码后跳过去 */
export const PageJump = _component(
  ({
    _page: page = _bindable(1),
    pageCount,
    size,
    propsBefore,
    propsInput,
    propsAfter,
    ...rest
  }: PageJumpProps) => {
    const lang = useLang();
    const ui = useComponent(pageJumpRecipe, () => ({ size }), { size: 'sm' });
    // 输入框只在跳之前暂存页码，跳完清空
    let draft = _state<number | null>(null);
    watch(
      () => draft,
      (target) => {
        if (target == null) return;
        const next = clamp(Math.round(target), 1, Math.max(1, pageCount));
        if (next !== page) page = next;
        draft = null;
      },
    );

    return () => {
      const s = ui().parts;
      return (
        <div {...mergeAttrs<'div'>(s.root, rest)}>
          {lang.pageJumpBefore && (
            <span {...mergeAttrs<'span'>({ ...s.text, 'aria-hidden': true }, propsBefore)}>
              {lang.pageJumpBefore}
            </span>
          )}
          <NumberField
            {...mergePartProps<NumberFieldProps>(
              {
                'aria-label': lang.pageJumpLabel,
                min: 1,
                max: Math.max(1, pageCount),
                stepper: false,
                propsRoot: s.input as PartProps<'div'>,
              },
              propsInput,
            )}
            _value={draft}
          />
          {lang.pageJumpAfter && (
            <span {...mergeAttrs<'span'>({ ...s.text, 'aria-hidden': true }, propsAfter)}>
              {lang.pageJumpAfter}
            </span>
          )}
        </div>
      );
    };
  },
);
