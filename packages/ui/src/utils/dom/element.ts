/**
 * 元素小工具：模板 ref 的取值换成 DOM 元素；判断是不是元素（服务端渲染时没有 HTMLElement 这个全局，也能安全调用）；
 * 把元素滚到它所在滚动区域的可见处
 */

/** 是不是 HTML 元素；服务端渲染时总是 false（直接写 `instanceof HTMLElement` 在服务端会抛 ReferenceError） */
export function isHTMLElement(value: unknown): value is HTMLElement {
  return typeof HTMLElement !== 'undefined' && value instanceof HTMLElement;
}

/** ref 落在组件上拿到的是组件实例，取它的根元素；本来就是元素时原样返回 */
export function toElement(value: unknown): HTMLElement | null {
  if (isHTMLElement(value)) return value;
  const root = (value as { $el?: unknown } | null)?.$el;
  return isHTMLElement(root) ? root : null;
}

/**
 * 图片是不是已经加载好了：load 在监听接上之前就发生过时（服务端渲染后水合、缓存里的图）不会再来一次，
 * 元素挂上时用它补一次
 */
export function imageLoaded(element: unknown): boolean {
  return element instanceof HTMLImageElement && element.complete && element.naturalWidth > 0;
}

/** 竖向能滚动、且内容确实放不下的元素 */
function scrollsVertically(element: HTMLElement): boolean {
  const { overflowY } = getComputedStyle(element);
  return (
    (overflowY === 'auto' || overflowY === 'scroll') && element.scrollHeight > element.clientHeight
  );
}

/**
 * 把元素滚到最近的可滚动祖先（侧栏、列表）的中间；已经整个看得见时不动。
 * 只动那一个滚动区域，不滚整页（scrollIntoView 会把每一层祖先连同窗口都滚）。没有这样的祖先时什么也不做。
 *
 *   watch(() => current, (value) => value && revealInScrollParent(element), { flush: 'post' });
 */
export function revealInScrollParent(element: HTMLElement): void {
  let parent = element.parentElement;
  while (parent && parent !== document.body && !scrollsVertically(parent))
    parent = parent.parentElement;
  if (!parent || parent === document.body) return;
  const box = parent.getBoundingClientRect();
  const rect = element.getBoundingClientRect();
  if (rect.top >= box.top && rect.bottom <= box.bottom) return;
  const top = rect.top - box.top + parent.scrollTop - (parent.clientHeight - rect.height) / 2;
  parent.scrollTo({ top: Math.max(0, top) });
}
