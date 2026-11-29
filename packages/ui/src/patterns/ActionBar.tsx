/**
 * 吸底的操作栏（div）：长表单、详情页底部的“取消 / 保存草稿 / 提交”，滚动时一直贴在滚动区域的底边，不用滚到底才能提交。
 *
 *   <ActionBar start={form.dirty ? '有未保存的改动' : undefined}>
 *     <Button variant="ghost" tone="neutral">取消</Button>
 *     <Button type="submit" loading={form.submitting}>提交</Button>
 *   </ActionBar>
 *
 * 放在要跟着滚动的内容的最后（表单里、卡片里、页面主区里都行）：position: sticky 贴着最近的滚动容器的底边。
 * 下面还有被盖住的内容时（贴在底边、还没滚到它原本的位置）带阴影、data-stuck，提示还能往下滚；滚到底时与内容平齐。
 * start 是起始边的说明（未保存的改动、校验汇总），children 是结束边的按钮。
 *
 * 部件见 actionBarRecipe（createUi / Provider 的 components.ActionBar 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useIntersectionObserver } from '../utils/dom/intersection';
import { hasContent, mergeAttrs, type PartProps } from '../utils/props';
import { t } from '../config/theme/tokens';
import { useComponent } from '../config/components';
import { relativeFontSizes } from '../utils/style/typography';

/** ActionBar 的选项：可以在 createUi / Provider 的 components.ActionBar.defaults 里统一设置 */
export interface ActionBarOptions {
  /**
   * 贴在滚动区域的底边；false 时是普通的一行（如对话框里已经固定的底栏）
   * @default true
   */
  sticky?: boolean;
}

/** 未声明的属性落到外层 div 上 */
export interface ActionBarProps extends PartProps<'div'>, ActionBarOptions {
  /** 起始边的内容：未保存的改动、已选几项、校验汇总 */
  start?: VNodeChild;
  /** 起始边内容的部件属性 */
  propsStart?: PartProps<'div'>;
  /** 按钮区的部件属性 */
  propsActions?: PartProps<'div'>;
  /** 按钮：靠结束边排开 */
  children?: VNodeChild;
}

/**
 * 吸底操作栏的配方：部件 root、start（起始边的说明）、actions（按钮区）。
 * 档位：sticky（贴在滚动区域的底边）、stuck（盖着下面的内容）
 */
export const actionBarRecipe = css.recipe({
  name: 'ActionBar',
  parts: ['root', 'start', 'actions'],
  base: {
    root: {
      display: 'flex',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '_md',
      paddingBlock: '_md',
      paddingInline: '_lg',
      borderBlockStartWidth: '_xs',
      borderBlockStartStyle: 'solid',
      borderBlockStartColor: '_borderMuted',
      backgroundColor: '_surface',
      transition: `box-shadow ${t.durations.md} ${t.easings.standard}`,
    },
    // 说明文字比所在文字小一档（0.93em ≈ 默认字号下的 sm）
    start: { flexGrow: 1, minWidth: 0, color: '_textMuted', fontSize: relativeFontSizes.sm },
    actions: {
      display: 'flex',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '_sm',
      marginInlineStart: 'auto',
    },
  },
  variants: {
    // 往下多出一条线宽：贴着底边时有 1px 在滚动区域外，交叉比例小于 1，据此判断“盖着下面的内容”；
    // 贴着视口底边时让开手机的安全区（主屏幕指示条），按钮不被它压住
    sticky: {
      true: {
        root: {
          position: 'sticky',
          insetBlockEnd: `calc(-1 * ${t.borderWidths.xs})`,
          zIndex: 1,
          paddingBlockEnd: `calc(${t.space.md} + env(safe-area-inset-bottom, 0px))`,
        },
      },
      false: {},
    },
    // 盖着下面的内容：阴影提示还能往下滚
    stuck: { true: { root: { boxShadow: '_md', borderBlockStartColor: '_border' } }, false: {} },
  },
});

/** 吸底操作栏的部件（createUi / Provider 的 components.ActionBar.styles 按它定制） */
export type ActionBarPart = (typeof actionBarRecipe.parts)[number];

/** 吸底的操作栏：起始边的说明、结束边的按钮；盖着下面的内容时带阴影 */
export const ActionBar = _component(
  ({ start, sticky, propsStart, propsActions, children, ...rest }: ActionBarProps) => {
    let root = _state.raw<HTMLElement | null>(null);
    let stuck = _state(false);
    const ui = useComponent(actionBarRecipe, () => ({ sticky }), { sticky: true });

    // 贴着底边时栏有一条线宽露在滚动区域外（见 sticky 档位）：没有完整可见就是盖着下面的内容
    useIntersectionObserver(
      () => (ui().options.sticky ? root : null),
      ([entry]) => (stuck = !!entry && entry.isIntersecting && entry.intersectionRatio < 1),
      () => ({ threshold: [0, 1] }),
    );

    return () => {
      const shown = ui().options.sticky && stuck;
      const s = ui({ stuck: shown }).parts;
      return (
        <div
          {...mergeAttrs<'div'>(s.root, rest, { ref: _toRef(root) })}
          data-stuck={shown || undefined}
        >
          {hasContent(start) && <div {...mergeAttrs<'div'>(s.start, propsStart)}>{start}</div>}
          <div {...mergeAttrs<'div'>(s.actions, propsActions)}>{children}</div>
        </div>
      );
    };
  },
);
