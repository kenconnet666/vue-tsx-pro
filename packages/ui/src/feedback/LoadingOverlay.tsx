/**
 * 加载遮罩（div）：盖住一块区域（卡片、表单、图表），内容保留在下面，中间显示加载指示。
 *
 *   <LoadingOverlay loading={saving}>
 *     <Form controller={form}>…</Form>
 *   </LoadingOverlay>
 *
 * 外层带 aria-busy；遮罩防闪烁（useDelayedLoading：很快完成时不出现，出现后至少显示一会儿），淡入淡出（usePresence）。
 * 遮罩挡住指针操作；键盘仍可操作下面的内容，需要禁止时由内容自己处理（如表单的 disabled）。
 * 部件见 loadingOverlayRecipe（createUi / Provider 的 components.LoadingOverlay 按它定制）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { Spinner, type SpinnerProps } from '../base/Spinner';
import { useLang } from '../config/context';
import { useDelayedLoading } from '../utils/motion/delayed-loading';
import { usePresence } from '../utils/motion/presence';
import { mergeAttrs, mergePartProps, type PartProps } from '../utils/props';
import { presenceStyles } from '../utils/style/transitions';
import { t } from '../config/theme/tokens';
import { useComponent } from '../config/components';

/** 忙碌由组件按 loading 管理 */
export type LoadingOverlayManaged = 'aria-busy';

/** LoadingOverlay 的选项：可以在 createUi / Provider 的 components.LoadingOverlay.defaults 里统一设置 */
export interface LoadingOverlayOptions {
  /**
   * 遮罩下的内容模糊
   * @default false
   */
  blur?: boolean;
}

/** 未声明的属性落到外层 div 上 */
export interface LoadingOverlayProps
  extends PartProps<'div', LoadingOverlayManaged>, LoadingOverlayOptions {
  /** 加载中：盖上遮罩 */
  loading?: boolean;
  /** 读屏念的说明，默认取语言包（加载中） */
  label?: string;
  /** 遮罩的部件属性 */
  propsOverlay?: PartProps<'div'>;
  /** 加载指示的部件属性 */
  propsSpinner?: Partial<SpinnerProps>;
  children?: VNodeChild;
}

/**
 * 加载遮罩的配方：部件 root、blocker（遮罩出现前先拦指针的一层）、overlay、spinner；档位：blur
 */
export const loadingOverlayRecipe = css.recipe({
  name: 'LoadingOverlay',
  parts: ['root', 'blocker', 'overlay', 'spinner'],
  base: {
    // 遮罩按外层定位
    root: { position: 'relative' },
    // 遮罩的外观延迟出现（防闪烁），拦指针不能等：loading 一开始先盖一层看不见的
    blocker: { position: 'absolute', inset: 0, zIndex: 1 },
    overlay: {
      position: 'absolute',
      inset: 0,
      zIndex: 1,
      display: 'grid',
      placeItems: 'center',
      borderRadius: 'inherit',
      backgroundColor: `color-mix(in srgb, ${t.colors.surface} 70%, transparent)`,
      opacity: { default: 1, '@starting-style': 0 },
      transition: `opacity ${t.durations.md} ${t.easings.enter}`,
    },
    spinner: { fontSize: '_xl', color: '_accent' },
  },
  variants: {
    blur: { true: { overlay: { backdropFilter: `blur(${t.blurs.xs})` } }, false: {} },
  },
});

/** 加载遮罩的部件（createUi / Provider 的 components.LoadingOverlay.styles 按它定制） */
export type LoadingOverlayPart = (typeof loadingOverlayRecipe.parts)[number];

/** 加载遮罩：盖住内容，显示加载指示 */
export const LoadingOverlay = _component(
  ({
    loading = false,
    label,
    blur,
    propsOverlay,
    propsSpinner,
    children,
    ...rest
  }: LoadingOverlayProps) => {
    const lang = useLang();
    const shown = useDelayedLoading(() => loading);
    const presence = usePresence(() => shown.value);
    const ui = useComponent(loadingOverlayRecipe, () => ({ blur }), { blur: false });

    return () => {
      const s = ui().parts;
      return (
        <div
          {...mergeAttrs<'div'>(s.root, rest, {
            'aria-busy': loading || undefined,
          })}
        >
          {children}
          {loading && !presence.mounted && (
            <div aria-hidden="true" {...mergeAttrs<'div'>(s.blocker)} />
          )}
          {presence.mounted && (
            <div
              {...mergeAttrs<'div'>(
                {
                  ...s.overlay,
                  sx: [s.overlay.sx, presence.state === 'closed' && presenceStyles.leaving],
                },
                propsOverlay,
                { ref: presence.ref },
              )}
              data-state={presence.state}
            >
              <Spinner
                {...mergePartProps<SpinnerProps>(
                  { ...s.spinner, label: label ?? lang.loading },
                  propsSpinner,
                )}
              />
            </div>
          )}
        </div>
      );
    };
  },
);
