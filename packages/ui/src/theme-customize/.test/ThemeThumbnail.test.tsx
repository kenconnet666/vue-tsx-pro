// ThemeThumbnail：套上这套主题的变量（data-theme），对读屏隐藏；卡片里的各部件接部件属性
import { expect, it } from 'vitest';
import { builtinThemes } from '../../config/theme/builtin';
import { mount } from '../../utils/.test/mount';
import { ThemeThumbnail } from '../ThemeThumbnail';

it('套着主题、对读屏隐藏；卡片、标题、正文、按钮是部件，接各自的属性', () => {
  const root = mount(() => (
    <ThemeThumbnail
      theme={builtinThemes.forest}
      class="thumb"
      propsCard={{ class: 'card' }}
      propsTitle={{ class: 'title' }}
      propsLine={{ class: 'line' }}
      propsButton={{ class: 'button' }}
    />
  ));
  const thumb = root.querySelector('.thumb')!;
  expect(thumb.getAttribute('data-theme')).toBe('forest');
  expect(thumb.getAttribute('aria-hidden')).toBe('true');
  for (const part of ['card', 'title', 'line', 'button']) {
    const node = thumb.querySelector(`.${part}`)!;
    expect(node.getAttribute('data-scope')).toBe('theme-thumbnail');
    expect(node.getAttribute('data-part')).toBe(part);
  }
});

it('换一套主题，套的变量跟着换', () => {
  const root = mount(() => (
    <>
      <ThemeThumbnail theme={builtinThemes.light} />
      <ThemeThumbnail theme={builtinThemes.dark} />
    </>
  ));
  const [light, dark] = root.querySelectorAll<HTMLElement>('[data-theme]');
  expect(light!.dataset.theme).toBe('light');
  expect(dark!.dataset.theme).toBe('dark');
});
