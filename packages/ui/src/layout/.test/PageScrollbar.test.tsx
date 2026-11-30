// PageScrollbar：挂载期间用一个 <style> 隐藏页面的原生滚动条，卸载时随之移除；部件属性落到轨道与滑块上
import { expect, it } from 'vitest';
import { nextTick } from 'vue';
import { mount } from '../../utils/.test/mount';
import { PageScrollbar } from '../PageScrollbar';

const hiding = () =>
  [...document.querySelectorAll('style')].some((style) =>
    style.textContent?.includes('html{scrollbar-width:none}'),
  );

it('挂载期间隐藏原生滚动条，卸载后恢复；轨道、滑块接部件属性', async () => {
  let shown = _state(true);
  const root = mount(() =>
    shown ? (
      <PageScrollbar
        propsScrollbar={{ class: 'page-track' }}
        propsThumb={{ class: 'page-thumb' }}
      />
    ) : null,
  );
  await nextTick();
  expect(hiding()).toBe(true);
  const track = root.querySelector('.page-track')!;
  expect(track.getAttribute('aria-hidden')).toBe('true');
  expect(track.querySelector('.page-thumb')).not.toBeNull();

  shown = false;
  await nextTick();
  expect(hiding()).toBe(false);
});
