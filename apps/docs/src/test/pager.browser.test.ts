import { createUi } from '@zerodep-dev/vue-tsx-pro-ui';
import { expect, it } from 'vitest';
import { createApp, defineComponent, h, nextTick } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { App } from '../App';

it('页尾翻篇后聚焦新文章标题，其他位置发起的换页保留原焦点', async () => {
  const paths = ['/components/button', '/components/icon'];
  const router = createRouter({
    history: createMemoryHistory(),
    routes: paths.map((path) => ({ path, component: defineComponent(() => () => h('h1', path)) })),
  });
  await router.push(paths[0]!);
  const host = document.body.appendChild(document.createElement('div'));
  const app = createApp(App).use(router).use(createUi());
  try {
    app.mount(host);
    const link = host.querySelector<HTMLAnchorElement>('nav[aria-label="翻页"] a[rel=next]')!;
    link.focus();
    await router.push(paths[1]!);
    await nextTick();
    await nextTick();
    const heading = host.querySelector('h1')!;
    expect(heading.textContent).toBe(paths[1]);
    expect(document.activeElement).toBe(heading);
    expect(heading.tabIndex).toBe(-1);

    const outside = host.appendChild(document.createElement('button'));
    outside.focus();
    await router.push(paths[0]!);
    await nextTick();
    expect(document.activeElement).toBe(outside);
  } finally {
    app.unmount();
    host.remove();
  }
});
