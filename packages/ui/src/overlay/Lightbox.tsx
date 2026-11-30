/**
 * 图片预览（全屏的模态 dialog）：深色背景上看大图——缩放、拖动、旋转、还原、下载，几张图时左右切换。
 * Image 的 preview 打开它（同一个 ImageGroup 里的图共用一个），也可以单独用。参考 Ant Design Image 的预览、Element Plus 的 image-viewer。
 *
 *   <Lightbox _open={viewing} _index={at} items={[{ src: '/photos/1.jpg', alt: '支架正面' }, …]} />
 *
 * - 平移与缩放建在 usePanZoom 上：拖动平移，滚轮、触控板、捏合以指针为中心缩放，双击放大 / 还原；
 *   打开或换一张时整张图放进视口（不超过原大）。旋转以 90° 为一档，转完重新放进视口。
 * - 键盘：← / → 上一张、下一张，+ / − 缩放，0 还原，R 向右旋转，Esc 关闭；焦点在工具栏与图片区之间循环（模态）。
 * - 读屏：dialog 的名称是“图片预览”，图片区是 role="img"、名称是图片的 alt；换一张时念出“第 2 张，共 5 张”。
 *
 * 部件：Root（dialog）、Toolbar（div）、Counter（span）、Viewport（div）、Image（img）、Previous、Next（IconButton）、Caption（div）。
 */
import { ChevronLeft, ChevronRight, Download, RotateCcw, RotateCw, Undo2, X } from '@lucide/icons';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import { nextTick, onBeforeUnmount, type VNodeChild } from 'vue';
import { IconButton, type IconButtonProps } from '../base/IconButton';
import { IconLinkButton, type IconLinkButtonProps } from '../base/IconLinkButton';
import { useLang } from '../config/context';
import { clamp } from '../utils/data/number';
import { openSetter, type OpenChangeProps, type OpenChangeReasons } from '../utils/dom/open-change';
import { openModalDialog } from '../utils/dom/overlay';
import { usePanZoom } from '../utils/dom/pan-zoom';
import { mergeAttrs, mergePartProps, type PartProps } from '../utils/props';
import { ZoomControls, type ZoomControlsProps } from '../navigation/ZoomControls';
import { transitions } from '../utils/style/transitions';
import { t } from '../config/theme/tokens';
import { useComponent } from '../config/components';
import type { PartLayer } from '../config/styles';

/** 一张图 */
export interface LightboxItem {
  /** 大图的地址 */
  src: string;
  /** 图片的说明（读屏念它） */
  alt: string;
  /** 图片下方的说明文字 */
  caption?: VNodeChild;
  /** 下载时的文件名；false 不显示下载按钮 */
  download?: string | false;
}

/** 打开、关联由组件管理；未声明的属性落到 dialog 上 */
export interface LightboxProps
  extends PartProps<'dialog', 'open' | 'aria-label' | 'aria-labelledby'>, OpenChangeProps {
  /** 是否打开：父级写 _open={x}；Esc、关闭按钮会关上并写回 */
  _open?: boolean;
  /** 图片 */
  items: readonly LightboxItem[];
  /** 当前第几张，从 0 开始：父级可以写 _index={x} */
  _index?: number;
  /** 到头之后从另一头继续，默认 false */
  loop?: boolean;
  /** 工具栏按钮的部件属性 */
  propsButton?: Partial<IconButtonProps>;
  /** 图片区（视口）的部件属性 */
  propsViewport?: PartProps<'div', 'aria-label' | 'role' | 'tabindex'>;
  /** 说明文字的部件属性 */
  propsCaption?: PartProps<'div'>;
  /** 顶部工具栏的部件属性 */
  propsToolbar?: PartProps<'div'>;
  /** “第几张 / 共几张”的部件属性（播报由组件管理） */
  propsCounter?: PartProps<'span', 'aria-live'>;
  /** 缩放按钮（ZoomControls：缩小、比例、放大）的部件属性；比例与点击由组件管理 */
  propsZoom?: Omit<Partial<ZoomControlsProps>, 'scale' | 'onZoomIn' | 'onZoomOut' | 'onReset'>;
  /** 装图片的那一层（缩放、平移落在它上面）的部件属性 */
  propsContent?: PartProps<'div'>;
  /** 图片的部件属性；地址、加载、拖动由组件管理 */
  propsImage?: PartProps<'img', 'src' | 'draggable' | 'onLoad'>;
}

/** 左右翻页按钮：竖直居中压在图片上 */
const side = { position: 'absolute', top: '50%', translate: '0 -50%', zIndex: 1 } as const;

/**
 * 图片预览的配方：部件 root（dialog）、toolbar、counter（第几张）、zoom（缩放按钮，ZoomControls）、viewport（拖动、缩放的区域）、
 * content（跟着平移缩放的那层）、image、button（深色背景上的按钮）、previous / next（左右翻页）、caption。
 * 拖动中不要过渡的动画、位置与大小叠在后面
 */
export const lightboxRecipe = css.recipe({
  name: 'Lightbox',
  parts: [
    'root',
    'toolbar',
    'counter',
    'zoom',
    'viewport',
    'content',
    'image',
    'button',
    'previous',
    'next',
    'caption',
  ],
  base: {
    root: [
      {
        // 占满视口：原生 dialog 默认有最大宽高与边框
        boxSizing: 'border-box',
        width: '100vw',
        height: '100dvh',
        maxWidth: 'none',
        maxHeight: 'none',
        margin: 0,
        padding: 0,
        borderWidth: 0,
        display: { default: 'none', ':modal': 'flex' },
        flexDirection: 'column',
        // 图片预览总是深色背景：不跟主题变（看图片本身的颜色）
        backgroundColor: '_scrimStrong',
        color: '_onScrim',
        colorScheme: 'dark',
      },
      transitions.backdrop,
    ],
    toolbar: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: '_xs',
      paddingBlock: '_sm',
      paddingInline: '_md',
      flexShrink: 0,
    },
    counter: {
      marginInlineEnd: 'auto',
      fontVariantNumeric: 'tabular-nums',
      fontSize: '_sm',
      opacity: 0.8,
    },
    zoom: {},
    viewport: {
      position: 'relative',
      flexGrow: 1,
      minHeight: 0,
      overflow: 'hidden',
      cursor: { default: 'grab', _active: 'grabbing' },
      outline: 'none',
    },
    // 平移与缩放作用在它上面（transform-origin 左上角）；它的大小是旋转之后图片占的框
    content: { position: 'absolute', top: 0, left: 0, transformOrigin: '0 0' },
    // 图片以框的中心旋转
    image: {
      position: 'absolute',
      top: '50%',
      left: '50%',
      maxWidth: 'none',
      userSelect: 'none',
      pointerEvents: 'none',
    },
    previous: { ...side, insetInlineStart: '_md' },
    next: { ...side, insetInlineEnd: '_md' },
    caption: {
      flexShrink: 0,
      paddingBlock: '_md',
      paddingInline: '_xl',
      textAlign: 'center',
      fontSize: '_sm',
      opacity: 0.9,
    },
    // 深色背景上的按钮：文字白色，悬停时浅一点的底
    button: {
      color: '_onScrim',
      backgroundColor: {
        default: 'transparent',
        _hover: `color-mix(in srgb, ${t.colors.onScrim} 12%, transparent)`,
      },
    },
  },
});

/** 图片预览的部件（createUi / Provider 的 components.Lightbox.styles 按它定制） */
export type LightboxPart = (typeof lightboxRecipe.parts)[number];

/** 不在拖动、缩放时（按钮、键盘改的）：平移缩放带过渡 */
const lightboxStyles = css.create({
  smooth: { transitionProperty: 'transform', transitionDuration: '_md' },
});

/** Lightbox 的动态样式：平移缩放、框的大小、图片的大小与旋转 */
const lightboxDynamicStyles = css.create({
  transform: (transform: string) => ({ transform }),
  box: (width: number, height: number) => ({ width: `${width}px`, height: `${height}px` }),
  image: (width: number, height: number, degrees: number) => ({
    width: `${width}px`,
    height: `${height}px`,
    transform: `translate(-50%, -50%) rotate(${degrees}deg)`,
  }),
});

/** 图片预览：全屏 dialog，缩放、拖动、旋转、左右切换 */
export const Lightbox = _component(
  ({
    _open: open = _bindable(false),
    onOpenChange,
    items,
    _index: index = _bindable(0),
    loop = false,
    propsButton,
    propsViewport,
    propsCaption,
    propsToolbar,
    propsCounter,
    propsZoom,
    propsContent,
    propsImage,
    ...rest
  }: LightboxProps) => {
    const lang = useLang();
    let dialog = _state.raw<HTMLDialogElement | null>(null);
    let viewport = _state.raw<HTMLElement | null>(null);
    // 当前图片的原始大小（加载后知道）与旋转（0、90、180、270）
    let natural = _state<{ width: number; height: number } | null>(null);
    let rotation = _state(0);
    let release: (() => void) | undefined;
    let closing: keyof OpenChangeReasons | undefined;
    const setOpen = openSetter(
      () => open,
      (next) => (open = next),
      () => onOpenChange,
    );

    const current = () => items[clamp(index, 0, Math.max(0, items.length - 1))];
    /** 旋转之后图片占的框 */
    const box = () => {
      if (!natural) return { width: 0, height: 0 };
      const sideways = rotation % 180 !== 0;
      return sideways
        ? { width: natural.height, height: natural.width }
        : { width: natural.width, height: natural.height };
    };

    const view = usePanZoom({
      viewport: () => viewport,
      min: 0.05,
      max: 8,
      bounds: () => (natural ? box() : undefined),
      initial: () => ({ x: 0, y: 0, scale: 1 }),
    });

    /** 整张图放进视口（不超过原大）：打开、换一张、旋转之后 */
    function fitImage() {
      if (!natural) return;
      view.fit(box(), 24);
    }

    function go(step: 1 | -1) {
      if (items.length < 2) return;
      const next = index + step;
      if (next < 0 || next >= items.length) {
        if (!loop) return;
        index = (next + items.length) % items.length;
      } else index = next;
    }

    function rotate(step: 1 | -1) {
      rotation = (rotation + step * 90 + 360) % 360;
      void nextTick(fitImage);
    }

    function reset() {
      rotation = 0;
      void nextTick(fitImage);
    }

    function onLoad(event: Event) {
      const image = event.currentTarget as HTMLImageElement;
      natural = { width: image.naturalWidth, height: image.naturalHeight };
      void nextTick(fitImage);
    }

    function onKeydown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        // 从右到左排版时左右对调
        const rtl = dialog ? getComputedStyle(dialog).direction === 'rtl' : false;
        go((event.key === 'ArrowRight') !== rtl ? 1 : -1);
        event.preventDefault();
      } else if (event.key === 'r' || event.key === 'R') {
        rotate(1);
        event.preventDefault();
      }
    }

    function close() {
      closing = 'close';
      dialog?.close();
    }

    // 不论怎么关上（Esc、关闭按钮、open 改成 false），原生 close 事件都会来
    function onClose() {
      // 迟到的 close 事件（关了马上又开）：这时已经重新打开，不是这一次的关闭
      if (dialog?.open) return;
      release?.();
      release = undefined;
      const reason = closing ?? 'escape';
      closing = undefined;
      setOpen(false, reason);
    }

    // 换一张：原图大小重新量，方向回正
    _effect(() => {
      void current()?.src;
      natural = null;
      rotation = 0;
    });
    _effect(() => {
      if (open && dialog && !dialog.open) {
        release?.();
        release = openModalDialog(dialog);
        void nextTick(() => viewport?.focus());
      } else if (!open && dialog?.open) dialog.close();
    });
    // 预先加载前后两张：切换时不闪
    _effect(() => {
      if (!open) return;
      for (const step of [-1, 1]) {
        const neighbour = items[index + step];
        if (neighbour) new Image().src = neighbour.src;
      }
    });
    onBeforeUnmount(() => release?.());

    const ui = useComponent(lightboxRecipe, () => ({}));
    /** 这次渲染的部件层：渲染时算一次，各按钮共用 */
    let s = {} as Readonly<Record<LightboxPart, PartLayer>>;
    const button = (props: Partial<IconButtonProps>) =>
      mergePartProps<IconButtonProps>(
        {
          icon: X,
          variant: 'ghost',
          tone: 'neutral',
          ...s.button,
          'aria-label': '',
        },
        propsButton,
        props,
      );

    return () => {
      s = ui().parts;
      const item = current();
      const total = items.length;
      const { width, height } = box();
      const canDownload = item && item.download !== false;
      return (
        <dialog
          {...mergeAttrs<'dialog'>(s.root, rest, {
            ref: _toRef(dialog),
            'aria-label': lang.lightboxLabel,
            onClose,
            onKeydown,
          })}
        >
          <div {...mergeAttrs<'div'>(s.toolbar, propsToolbar)}>
            <span {...mergeAttrs<'span'>(s.counter, propsCounter, { 'aria-live': 'polite' })}>
              {total > 1 ? lang.slideCounter(index + 1, total) : ''}
            </span>
            <ZoomControls
              {...(mergePartProps<Partial<ZoomControlsProps>>(
                {
                  ...s.zoom,
                  size: 'md',
                  // 深色背景上的按钮：同工具栏的其他按钮
                  propsButton: { sx: s.button.sx, ...propsButton },
                  propsLevel: { sx: s.button.sx },
                },
                propsZoom,
                {
                  scale: view.scale,
                  onZoomIn: () => view.zoomIn(),
                  onZoomOut: () => view.zoomOut(),
                  onReset: () => view.zoomTo(1),
                },
              ) as ZoomControlsProps)}
            />
            <IconButton
              {...button({
                icon: RotateCcw,
                'aria-label': lang.lightboxRotateLeft,
                onClick: () => rotate(-1),
              })}
            />
            <IconButton
              {...button({
                icon: RotateCw,
                'aria-label': lang.lightboxRotateRight,
                onClick: () => rotate(1),
              })}
            />
            <IconButton
              {...button({ icon: Undo2, 'aria-label': lang.resetView, onClick: reset })}
            />
            {canDownload && (
              <IconLinkButton
                {...mergePartProps<IconLinkButtonProps>(
                  {
                    icon: Download,
                    variant: 'ghost',
                    tone: 'neutral',
                    ...s.button,
                    'aria-label': lang.lightboxDownload,
                    href: item.src,
                  },
                  // 下载而不是打开：download 是文件名，空字符串时用地址里的名字
                  { download: item.download ?? '' } as Partial<IconLinkButtonProps>,
                )}
              />
            )}
            <IconButton
              {...button({
                icon: X,
                'aria-label': lang.close,
                onClick: close,
              })}
            />
          </div>
          <div
            {...mergeAttrs<'div'>(s.viewport, propsViewport, {
              ...view.viewportProps,
              ref: _toRef(viewport),
              tabindex: 0,
              role: 'img',
              'aria-label': item?.alt,
            })}
          >
            {item && (
              <div
                {...mergeAttrs<'div'>(
                  {
                    ...s.content,
                    sx: [
                      s.content.sx,
                      !view.interacting && lightboxStyles.smooth,
                      lightboxDynamicStyles.transform(view.transform),
                      lightboxDynamicStyles.box(width, height),
                    ],
                  },
                  propsContent,
                )}
              >
                <img
                  key={item.src}
                  {...mergeAttrs<'img'>(
                    {
                      ...s.image,
                      sx: [
                        s.image.sx,
                        natural &&
                          lightboxDynamicStyles.image(natural.width, natural.height, rotation),
                      ],
                      alt: '',
                    },
                    propsImage,
                    { src: item.src, draggable: false, onLoad },
                  )}
                />
              </div>
            )}
          </div>
          {total > 1 && (loop || index > 0) && (
            <IconButton
              {...button({
                icon: ChevronLeft,
                propsIcon: { flipInRtl: true },
                radius: 'full',
                ...s.previous,
                sx: [s.button.sx, s.previous.sx],
                'aria-label': lang.lightboxPrevious,
                onClick: () => go(-1),
              })}
            />
          )}
          {total > 1 && (loop || index < total - 1) && (
            <IconButton
              {...button({
                icon: ChevronRight,
                propsIcon: { flipInRtl: true },
                radius: 'full',
                ...s.next,
                sx: [s.button.sx, s.next.sx],
                'aria-label': lang.lightboxNext,
                onClick: () => go(1),
              })}
            />
          )}
          {item?.caption != null && (
            <div {...mergeAttrs<'div'>(s.caption, propsCaption)}>{item.caption}</div>
          )}
        </dialog>
      );
    };
  },
);
