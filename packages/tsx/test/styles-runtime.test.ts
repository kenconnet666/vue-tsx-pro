// 运行时样式引擎：片段惰性、一次 attrs 合成一个类、合并语义、缓存命中返回同一个对象、动态样式只改变量、
// 变量组、主题、标记、token 短写与关键帧；配方按档位组合缓存
import { describe, expect, it } from 'vitest';
import { recipe, type RecipeExtension } from '../src/styles/recipe';
import {
  attrs,
  create,
  createTheme,
  defineMarker,
  defineTokens,
  defineVars,
  keyframes,
  styleText,
  when,
} from '../src/styles/runtime';

/** 某个类的全部规则文本（每条规则压成一行） */
/** 选中这些类（分段时一个元素有几个）的规则原文，按类的顺序 */
const rulesOf = (className: string | undefined) =>
  (className ?? '')
    .split(' ')
    .filter(Boolean)
    .flatMap((name) =>
      [...document.querySelector<HTMLStyleElement>('style[data-vue-tsx-pro]')!.sheet!.cssRules]
        .map((rule) => rule.cssText.replace(/\s+/g, ' '))
        .filter((rule) => new RegExp(`\\.${name}(?![\\w-])`).test(rule)),
    )
    .join('\n');

describe('create 与 attrs', () => {
  it('create 不插规则；attrs 把几个片段合成一个类，同样的组合只插一次、返回同一个对象', () => {
    const before = styleText();
    const styles = create({ a: { color: 'rgb(1, 2, 3)', paddingTop: 4 }, b: { marginTop: 2 } });
    expect(styleText()).toBe(before);
    const first = attrs(styles.a, styles.b);
    expect(first.class!.split(' ')).toHaveLength(1);
    expect(rulesOf(first.class)).toMatch(
      /color: rgb\(1, 2, 3\).*padding-top: 4px.*margin-top: 2px/,
    );
    expect(attrs(styles.a, false, null, [styles.b])).toBe(first);
  });

  it('后面的普通值整体替换（含前面的条件值）；条件对象逐项合并，条件里的 null 表示不改', () => {
    const styles = create({
      base: { color: { default: 'rgb(10, 0, 0)', ':hover': 'rgb(20, 0, 0)' } },
      plain: { color: 'rgb(30, 0, 0)' },
      hoverOnly: { color: { default: null, ':hover': 'rgb(40, 0, 0)' } },
    });
    const replaced = rulesOf(attrs(styles.base, styles.plain).class);
    expect(replaced).toContain('rgb(30, 0, 0)');
    expect(replaced).not.toContain(':hover');
    const merged = rulesOf(attrs(styles.base, styles.hoverOnly).class);
    expect(merged).toContain('rgb(10, 0, 0)');
    expect(merged).toMatch(/:hover \{ color: rgb\(40, 0, 0\)/);
    expect(merged).not.toContain('rgb(20, 0, 0)');
  });

  it('简写在前、长属性在后；条件块按 :hover < @media 排，@media 里重复类名压过伪类', () => {
    const styles = create({
      box: {
        paddingTop: 1,
        padding: 2,
        color: { default: 'red', '@media (min-width: 1px)': 'blue', ':hover': 'green' },
      },
    });
    const name = attrs(styles.box).class!;
    const rules = rulesOf(name);
    // 简写排在前面，长属性的值留下来（与书写顺序无关）
    // （CSSOM 可能把它们合回一个简写：上边 1px、其余 2px）
    expect(rules).toMatch(/padding: 1px 2px 2px|padding-top: 1px/);
    expect(rules.indexOf(':hover')).toBeLessThan(rules.indexOf('@media'));
    expect(rules).toContain(`.${name}.${name} { color: blue; }`);
  });

  it('焦点的条件排在悬停后面：键盘聚焦时悬停盖不掉焦点样式（别名与原写法都一样）', () => {
    const styles = create({
      handle: {
        color: { default: 'red', _focusVisible: 'blue', _hover: 'green', _focusWithin: 'purple' },
        backgroundColor: { default: 'white', ':focus-visible': 'black', ':hover': 'gray' },
      },
    });
    const rules = rulesOf(attrs(styles.handle).class);
    expect(rules.indexOf(':hover')).toBeLessThan(rules.indexOf(':focus-within'));
    expect(rules.indexOf(':focus-within')).toBeLessThan(rules.indexOf(':focus-visible'));
    expect(rules.lastIndexOf(':hover')).toBeLessThan(rules.indexOf(':focus-visible'));
  });

  it('_hover、_active 不可用时不算：排除写在 :where 里不加特异性，先后仍按 :hover、:active 排', () => {
    const styles = create({
      row: {
        backgroundColor: { default: 'white', _active: 'black', _hover: 'gray', _disabled: 'pink' },
      },
    });
    // 各环境的 cssText 空格写法不一，去掉空格再比
    const rules = rulesOf(attrs(styles.row).class).replace(/ /g, '');
    const enabled = ':where(:not(:disabled,[aria-disabled="true"],[data-disabled]))';
    expect(rules).toContain(`:hover${enabled}{background-color:gray;}`);
    expect(rules).toContain(`:active${enabled}{background-color:black;}`);
    expect(rules.indexOf(':is(:disabled')).toBeLessThan(rules.indexOf(':hover:where'));
    expect(rules.indexOf(':hover:where')).toBeLessThan(rules.indexOf(':active:where'));
  });

  it('条件别名换成 aria / data 选择器；属性选择器包成 :is(…)，顶层条件块也行；写错的条件直接报错', () => {
    const styles = create({ tab: { color: { default: 'gray', _selected: 'black' } } });
    expect(rulesOf(attrs(styles.tab).class)).toContain('[aria-selected="true"]');
    const flags = create({
      row: { color: { default: 'gray', '[data-hot]': 'red' }, '[data-dense]': { padding: 2 } },
    });
    const rules = rulesOf(attrs(flags.row).class);
    expect(rules).toMatch(/:is\(\[data-hot\]\) \{ color: red/);
    expect(rules).toMatch(/:is\(\[data-dense\]\) \{ padding: 2px/);
    const wrong = create({ tab: { color: { default: 'gray', 'data-x': 'black' } } });
    expect(() => attrs(wrong.tab)).toThrow(/不是伪类/);
  });

  it('动态样式：没变过的属性写进类里，变过的转成变量；转成变量后值再变，类不变、不插新规则', () => {
    const styles = create({ size: (width: number) => ({ width, height: 6 }) });
    const first = attrs(styles.size(120));
    expect(first.style).toBeUndefined();
    expect(rulesOf(first.class)).toContain('width: 120px');
    const second = attrs(styles.size(80));
    expect(second.style).toEqual({ '--x-width': '80px' });
    const rules = rulesOf(second.class);
    expect(rules).toContain('width: var(--x-width)');
    expect(rules).toContain('height: 6px');
    const text = styleText();
    const third = attrs(styles.size(60));
    expect(third.class).toBe(second.class);
    expect(third.style).toEqual({ '--x-width': '60px' });
    expect(styleText()).toBe(text);
  });

  it('when.ancestor 生成 :where 选择器，类名多重复一次；标记放进 attrs 挂上它的类', () => {
    const marker = defineMarker('xmarker');
    expect(attrs(marker).class).toBe('xmarker');
    const styles = create({
      link: { opacity: { default: 0, [when.ancestor(':hover', marker)]: 1 } },
    });
    const name = attrs(styles.link).class!;
    expect(styleText()).toContain(`.${name}.${name}:where(.xmarker:hover *)`);
  });
});

describe('变量组、主题、token 与关键帧', () => {
  it('defineVars：变量名由组名与键决定，条件值进 @ 规则；同名再定义换成新值', () => {
    const vars = defineVars('test-vars', {
      textMuted: '#666',
      speed: { default: '200ms', '@media (prefers-reduced-motion: reduce)': '0ms' },
    });
    expect(vars).toEqual({
      textMuted: 'var(--test-vars-text-muted)',
      speed: 'var(--test-vars-speed)',
    });
    expect(styleText()).toContain(':root{--test-vars-text-muted:#666;--test-vars-speed:200ms}');
    expect(styleText()).toContain(
      '@media (prefers-reduced-motion: reduce){:root{--test-vars-speed:0ms}}',
    );
    defineVars('test-vars', { textMuted: '#777', speed: '1ms' });
    expect(styleText()).toContain(':root{--test-vars-text-muted:#777;--test-vars-speed:1ms}');
    expect(styleText()).not.toContain('#666');
  });

  it('变量组的 token 作为键：设置那个变量', () => {
    const vars = defineVars('test-glow', { glow: 'red' });
    const styles = create({ box: { [vars.glow]: 'blue' } });
    expect(rulesOf(attrs(styles.box).class)).toContain('--test-glow-glow: blue');
  });

  it('token 短写：按属性找组，带组名的任何属性都能用；写错时报错', () => {
    defineTokens({
      space: defineVars('test-space', { md: '1em' }),
      colors: defineVars('test-colors', { fg: '#111' }),
    });
    const styles = create({
      box: { padding: '_md', outlineColor: '_colors.fg', width: '_space.md' },
      bad: { padding: '_nope' },
      // gridArea 没有短写对应的 token 组
      noGroup: { gridArea: '_md' },
    });
    const rules = rulesOf(attrs(styles.box).class);
    expect(rules).toContain('padding: var(--test-space-md)');
    expect(rules).toContain('outline-color: var(--test-colors-fg)');
    expect(rules).toContain('width: var(--test-space-md)');
    expect(() => styles.bad).toThrow(/找不到 token '_nope'/);
    expect(() => styles.noGroup).toThrow(/带组名/);
    expect(() => create({ calc: { margin: 'calc(-1 * _md)' } }).calc).toThrow(/t.组.md/);
    expect(rulesOf(attrs(create({ font: { fontFamily: 'my_font, sans' } }).font).class)).toContain(
      'my_font',
    );
  });

  it('主题类只改变量，和片段一起放进 attrs 时单独挂上；同一变量组后者覆盖前者', () => {
    const vars = defineVars('xaccent-group', { accent: 'black' });
    const green = createTheme(vars, { accent: 'rgb(0, 128, 0)' });
    const red = createTheme(vars, { accent: 'rgb(128, 0, 0)' });
    expect(styleText()).toContain('--xaccent-group-accent:rgb(0, 128, 0)');
    const styles = create({ box: { color: vars.accent } });
    const classes = attrs(green, styles.box, red).class!.split(' ');
    expect(classes).toHaveLength(2);
    expect(rulesOf(classes[1])).toContain('rgb(128, 0, 0)');
  });

  it('关键帧：返回动画名，规则只插一次', () => {
    const name = keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });
    expect(keyframes({ from: { opacity: 0 }, to: { opacity: 1 } })).toBe(name);
    expect(styleText()).toContain(`@keyframes ${name}`);
  });
});

describe('recipe', () => {
  const button = recipe({
    parts: ['root', 'icon'],
    base: { root: { display: 'inline-flex' }, icon: { flexShrink: 0 } },
    variants: {
      size: { sm: { root: { fontSize: 12 } }, md: { root: { fontSize: 14 } } },
      block: { true: { root: { width: '100%' } } },
    },
    compound: [{ match: { size: 'sm', block: true }, root: { paddingInline: 0 } }],
    defaults: { size: 'md' },
  });

  it('默认值、档位、组合档位按顺序排进每个部件；同一组合返回同一个结果', () => {
    const md = button();
    expect(md.root).toHaveLength(2);
    expect(md.icon).toHaveLength(1);
    const small = button({ size: 'sm', block: true });
    expect(small.root).toHaveLength(4);
    expect(button({ size: 'sm', block: true })).toBe(small);
    const rules = rulesOf(attrs(small.root).class);
    for (const text of ['display: inline-flex', 'font-size: 12px', 'width: 100%']) {
      expect(rules).toContain(text);
    }
  });

  it('扩展：基础与已有档位追加在配方之后，新的档位取值只用扩展的；同一组扩展结果有缓存', () => {
    const theme: RecipeExtension<'root' | 'icon'> = {
      base: { root: { display: 'flex' } },
      variants: { size: { md: { root: { fontSize: 15 } }, xl: { root: { fontSize: 20 } } } },
    };
    const md = button({}, theme);
    expect(md).toBe(button({}, theme));
    expect(md).not.toBe(button());
    const mdRules = rulesOf(attrs(md.root).class);
    expect(mdRules).toContain('display: flex');
    expect(mdRules).toContain('font-size: 15px');
    expect(rulesOf(attrs(button({ size: 'xl' }, theme).root).class)).toContain('font-size: 20px');
    // 两层扩展：后一层排在后面
    const inner: RecipeExtension<'root'> = { base: { root: { display: 'grid' } } };
    expect(rulesOf(attrs(button({}, theme, inner).root).class)).toContain('display: grid');
    expect(button.parts).toEqual(['root', 'icon']);
  });
});

describe('bind', () => {
  it('属性第一次变化时就地换成变量版的类，之后参数变化只改元素上的变量；组件都不重新渲染', async () => {
    const { createApp, h, nextTick, ref } = await import('vue');
    const { bind } = await import('../src/styles/runtime');
    const styles = create({ bar: (width: number) => ({ width, height: 6 }) });
    const width = ref(10);
    let renders = 0;
    const host = document.createElement('div');
    document.body.append(host);
    createApp({
      render() {
        renders++;
        return h('div', attrs(bind(styles.bar, () => [width.value] as [number])));
      },
    }).mount(host);
    const element = host.firstElementChild as HTMLElement;
    expect(rulesOf(element.className)).toContain('width: 10px');
    width.value = 30;
    await nextTick();
    await nextTick();
    expect(rulesOf(element.className)).toContain('width: var(--x-width)');
    expect(rulesOf(element.className)).toContain('height: 6px');
    expect(element.style.getPropertyValue('--x-width')).toBe('30px');
    expect(renders).toBe(1);
    for (const value of [12, 10, 50]) {
      width.value = value;
      await nextTick();
      expect(element.style.getPropertyValue('--x-width')).toBe(`${value}px`);
    }
    expect(renders).toBe(1);
  });
});

describe('select', () => {
  const mountWith = async (render: () => ReturnType<typeof import('vue').h>) => {
    const { createApp } = await import('vue');
    const host = document.createElement('div');
    document.body.append(host);
    const app = createApp({ render });
    app.mount(host);
    return { element: host.firstElementChild as HTMLElement, app };
  };

  it('状态变化时就地换组合类，组件不重新渲染；元素上别的类不动', async () => {
    const { h, nextTick, ref } = await import('vue');
    const { select } = await import('../src/styles/runtime');
    const styles = create({ row: { display: 'flex' }, hot: { color: 'red' } });
    const hot = ref(false);
    let renders = 0;
    const { element } = await mountWith(() => {
      renders++;
      const { class: className, ...rest } = attrs(
        styles.row,
        select(() => hot.value && styles.hot),
      );
      return h('div', { ...rest, class: ['mine', className] });
    });
    const plain = element.className;
    expect(rulesOf(attrs(styles.row).class)).toEqual(rulesOf(plain.replace('mine ', '')));
    hot.value = true;
    await nextTick();
    expect(element.classList.contains('mine')).toBe(true);
    expect(element.className).toBe(`mine ${attrs(styles.row, styles.hot).class}`);
    hot.value = false;
    await nextTick();
    expect(element.className).toBe(plain);
    expect(renders).toBe(1);
  });

  it('换过类之后组件因别的原因重新渲染：按当时的状态算出类，与元素上的一致', async () => {
    const { h, nextTick, ref } = await import('vue');
    const { select } = await import('../src/styles/runtime');
    const styles = create({
      base: { display: 'block' },
      on: { color: 'blue' },
      off: { color: 'gray' },
    });
    const on = ref(false);
    const other = ref(0);
    const { element } = await mountWith(() => {
      void other.value;
      return h(
        'div',
        attrs(
          styles.base,
          select(() => (on.value ? styles.on : styles.off)),
        ),
      );
    });
    const onClass = attrs(styles.base, styles.on).class;
    const offClass = attrs(styles.base, styles.off).class;
    expect(element.className).toBe(offClass);
    on.value = true;
    await nextTick();
    expect(element.className).toBe(onClass);
    other.value++;
    await nextTick();
    expect(element.className).toBe(onClass);
    on.value = false;
    await nextTick();
    expect(element.className).toBe(offClass);
    // 渲染时的类（虚拟节点里记着的）与现在相同：Vue 不改，元素上仍是 effect 换的
    other.value++;
    await nextTick();
    expect(element.className).toBe(offClass);
  });

  it('读取函数返回的不是样式时报错', async () => {
    const { select } = await import('../src/styles/runtime');
    expect(() => attrs(select(() => 'red' as never))).toThrow(/css.select/);
  });
});

describe('bind 与重新渲染', () => {
  it('组件因为别的状态重新渲染时复用元素上的 effect，不会越积越多；卸载后不再更新', async () => {
    const { createApp, h, nextTick, ref } = await import('vue');
    const { bind } = await import('../src/styles/runtime');
    const styles = create({ bar: (width: number) => ({ width }) });
    // 先让 width 转成变量：之后挂上的元素一开始就是变量版的类，不会因为换类重新渲染
    attrs(styles.bar(1));
    attrs(styles.bar(2));
    const width = ref(10);
    const other = ref(0);
    let reads = 0;
    const host = document.createElement('div');
    document.body.append(host);
    const app = createApp({
      render() {
        void other.value;
        return h(
          'div',
          attrs(
            bind(styles.bar, () => {
              reads++;
              return [width.value] as [number];
            }),
          ),
        );
      },
    });
    app.mount(host);
    for (let i = 0; i < 3; i++) {
      other.value++;
      await nextTick();
    }
    reads = 0;
    width.value = 40;
    await nextTick();
    expect(reads).toBe(1);
    app.unmount();
    reads = 0;
    width.value = 50;
    await nextTick();
    expect(reads).toBe(0);
  });
});

describe('bind 与同一元素上的其他动态样式', () => {
  it('绑定的 effect 只改自己的变量，不动同一元素上普通动态样式写的变量', async () => {
    const { createApp, h, nextTick, ref } = await import('vue');
    const { bind } = await import('../src/styles/runtime');
    const styles = create({
      bottom: (value: string) => ({ bottom: value }),
      height: (value: string) => ({ height: value }),
    });
    // 两个属性都先转成变量
    attrs(styles.bottom('1%'), styles.height('1%'));
    attrs(styles.bottom('2%'), styles.height('2%'));
    const height = ref('30%');
    const host = document.createElement('div');
    document.body.append(host);
    createApp({
      render: () =>
        h(
          'div',
          attrs(
            styles.bottom('10%'),
            bind(styles.height, () => [height.value] as [string]),
          ),
        ),
    }).mount(host);
    const element = host.firstElementChild as HTMLElement;
    height.value = '40%';
    await nextTick();
    expect(element.style.getPropertyValue('--x-height')).toBe('40%');
    expect(element.style.getPropertyValue('--x-bottom')).toBe('10%');
  });
});

describe('hotStyles（热更新原地生效）', () => {
  it('同一 id 再登记：返回旧对象，已用过的组合类按原类名改写规则', async () => {
    const { hotStyles } = await import('../src/styles/runtime');
    const first = hotStyles('hot.ts#styles', create({ box: { color: 'rgb(1, 1, 1)' } }));
    const name = attrs(first.box).class!;
    const second = hotStyles(
      'hot.ts#styles',
      create({ box: { color: 'rgb(2, 2, 2)' }, extra: { margin: 0 } }),
    );
    expect(second).toBe(first);
    expect(attrs(second.box).class).toBe(name);
    expect(rulesOf(name)).toContain('rgb(2, 2, 2)');
    expect(rulesOf(name)).not.toContain('rgb(1, 1, 1)');
    expect('extra' in second).toBe(true);
  });

  it('配方：同一段的片段不变、声明换新；新加的档位可用', async () => {
    const { hotStyles } = await import('../src/styles/runtime');
    const make = (color: string) =>
      recipe({
        parts: ['root'],
        base: { root: { color } },
        variants: { size: { sm: { root: { fontSize: 12 } } } },
      });
    const first = hotStyles('hot.ts#chip', make('rgb(3, 3, 3)'));
    const name = attrs(first().root).class!;
    const second = hotStyles(
      'hot.ts#chip',
      recipe({
        parts: ['root'],
        base: { root: { color: 'rgb(4, 4, 4)' } },
        variants: { size: { sm: { root: { fontSize: 12 } }, lg: { root: { fontSize: 18 } } } },
      }),
    );
    expect(second).toBe(first);
    expect(attrs(second().root).class).toBe(name);
    expect(rulesOf(name)).toContain('rgb(4, 4, 4)');
    expect(rulesOf(attrs(second({ size: 'lg' } as never).root).class)).toContain('18px');
  });
});

describe('稳定的绑定', () => {
  it('重新渲染时只换读取函数、不重跑 effect；之后参数变化照样只改变量', async () => {
    const { createApp, h, nextTick, ref } = await import('vue');
    const { bind } = await import('../src/styles/runtime');
    const styles = create({ bar: (width: number) => ({ width }) });
    attrs(styles.bar(1));
    attrs(styles.bar(2));
    const width = ref(10);
    const other = ref(0);
    let reads = 0;
    const host = document.createElement('div');
    document.body.append(host);
    createApp({
      render() {
        void other.value;
        const getter = () => {
          reads++;
          return [width.value] as [number];
        };
        return h('div', attrs(bind(styles.bar, getter, true)));
      },
    }).mount(host);
    const element = host.firstElementChild as HTMLElement;
    reads = 0;
    other.value++;
    await nextTick();
    // 只有渲染时取的那一次
    expect(reads).toBe(1);
    width.value = 70;
    await nextTick();
    expect(element.style.getPropertyValue('--x-width')).toBe('70px');
  });
});

describe('直接写的样式对象', () => {
  it('与 create 的样式一样参与合并；同样的内容每次渲染新建也得到同一个类，token 照样解析', () => {
    const styles = create({ box: { display: 'block', color: 'red' } });
    const first = attrs(styles.box, { color: 'blue', marginTop: 4 }).class!;
    expect(attrs(styles.box, { color: 'blue', marginTop: 4 }).class).toBe(first);
    expect(rulesOf(first)).toContain('color: blue');
    expect(rulesOf(first)).toContain('margin-top: 4px');
    expect(rulesOf(first)).not.toContain('color: red');
    expect(attrs({ color: { default: 'black', ':hover': 'green' } }).class).toBeTruthy();
  });
});

describe('绑定与 Vue 的刷新顺序', () => {
  // 样式绑定换类在 post 回调之前：_effect、watch(…, { flush: 'post' }) 里读到的总是新类
  const styles = create({ row: { display: 'flex' }, hot: { color: 'red' } });

  it.each([
    ['watchEffect', false],
    ['watchEffect', true],
    ['watch', false],
    ['watch', true],
  ] as const)('%s（同一轮里别的组件也要更新：%s）', async (kind, queued) => {
    const { createApp, h, nextTick, ref, watch, watchEffect } = await import('vue');
    const { select } = await import('../src/styles/runtime');
    const hot = ref(false);
    const other = ref(0);
    const seen: string[] = [];
    let element: HTMLElement | undefined;
    const host = document.createElement('div');
    document.body.append(host);
    createApp({
      setup() {
        if (kind === 'watchEffect')
          watchEffect(
            () => {
              void hot.value;
              if (element) seen.push(element.className);
            },
            { flush: 'post' },
          );
        else
          watch(
            () => hot.value,
            () => seen.push(element!.className),
            { flush: 'post' },
          );
        return () => {
          const { ref: bound, ...rest } = attrs(
            styles.row,
            select(() => hot.value && styles.hot),
          );
          return h('div', {
            ...rest,
            ref: (el: unknown) => {
              bound?.(el);
              element = (el as HTMLElement) ?? undefined;
            },
          });
        };
      },
    }).mount(host);
    // 别的组件读 other：改它让 Vue 的队列先排上，这个组件不重新渲染
    const elsewhere = document.createElement('div');
    document.body.append(elsewhere);
    createApp({ render: () => h('span', String(other.value)) }).mount(elsewhere);
    await nextTick();
    seen.length = 0;
    if (queued) other.value++;
    hot.value = true;
    await nextTick();
    expect(seen.at(-1)).toBe(attrs(styles.row, styles.hot).class);
  });
});

describe('简写与长属性跨片段合并', () => {
  it('后面的片段写简写：前面片段的长属性被它重设（后写的赢）；同一片段里长属性仍赢', () => {
    const styles = create({
      base: { paddingBlock: 1, paddingInlineStart: 2, paddingInlineEnd: 3, borderRadius: 4 },
      compact: { padding: 5 },
      row: { paddingInline: 6 },
      hover: { padding: { default: null, ':hover': 7 } },
    });
    const compact = rulesOf(attrs(styles.base, styles.compact).class!);
    expect(compact).toContain('padding: 5px');
    expect(compact).not.toMatch(/padding-inline-end|padding-block/);
    // border-radius 不归 padding 管
    expect(compact).toContain('border-radius: 4px');
    const row = rulesOf(attrs(styles.base, styles.row).class!);
    expect(row).toContain('padding-inline: 6px');
    expect(row).not.toMatch(/padding-inline-(start|end)/);
    expect(row).toMatch(/padding-block: 1px/);
    // 条件对象只去掉同一条件的：无条件的长属性留着
    const hover = rulesOf(attrs(styles.base, styles.hover).class!);
    expect(hover).toContain('padding-inline-end: 3px');
  });
});
