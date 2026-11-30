/**
 * 头像组（div，role="group"）：一排头像叠放，超过 max 的折叠成“+N”。协作者、参与人、点赞的人。
 *
 *   <AvatarGroup max={3} aria-label="协作者">
 *     {members.map((member) => <Avatar key={member.id} name={member.name} src={member.avatar} />)}
 *   </AvatarGroup>
 *
 * 头像的大小随组的 size（或上下文字号）；组里的 Avatar 经 AvatarGroupContext 得知自己在组里，叠放并加一圈页面底色的描边。
 * “+N”读屏念“还有 N 人”（语言包的 avatarMore）；total 给了时按它算 N（列表只拿到了一部分时）。
 * 部件见 avatarGroupRecipe（createUi / Provider 的 components.AvatarGroup 按它定制；“+N”的圆另外取 components.Avatar
 * 里组内头像的外层样式，和头像一样大、一样叠放）。
 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import type { VNodeChild } from 'vue';
import { useLang } from '../../config/context';
import { useComponent } from '../../config/components';
import { useRecipe } from '../../config/styles';
import { childNodes } from '../../utils/data/text';
import { mergeAttrs, type PartProps } from '../../utils/props';
import { radiusStyles, variantOf } from '../../utils/style/styles';
import { fontSizeStyles, relativeFontSizes, type TextSize } from '../../utils/style/typography';
import { AvatarGroupContext, avatarRecipe } from './Avatar';

/** 角色由组件管理 */
export type AvatarGroupManaged = 'role';

/** AvatarGroup 的选项：可以在 createUi / Provider 的 components.AvatarGroup.defaults 里统一设置 */
export interface AvatarGroupOptions {
  /** 最多显示几个头像，其余折叠成“+N”；不写时全部显示 */
  max?: number;
}

/** 未声明的属性落到 div 上；aria-label 是这组人的名称 */
export interface AvatarGroupProps extends PartProps<'div', AvatarGroupManaged>, AvatarGroupOptions {
  /** 总人数：列表只拿到前几个时给出，“+N”按它算 */
  total?: number;
  /** 字号档位，头像边长是它的 2.5 倍；不写时继承 */
  size?: TextSize;
  /** “+N”的部件属性 */
  propsMore?: PartProps<'span', 'role'>;
  /** “+N”文字的部件属性；读屏念的是 More 的 aria-label，这里对读屏隐藏 */
  propsMoreText?: PartProps<'span', 'aria-hidden'>;
  /** 头像（Avatar） */
  children?: VNodeChild;
}

/** 头像组的配方：部件 root、more（“+N”的圆）、moreText（圆里的文字）；档位 size（头像边长跟着字号） */
export const avatarGroupRecipe = css.recipe({
  name: 'AvatarGroup',
  parts: ['root', 'more', 'moreText'],
  base: {
    root: { display: 'inline-flex', alignItems: 'center' },
    more: { backgroundColor: '_fill', color: '_text' },
    // 字号缩在文字上：“+N”的圆仍和头像一样大
    moreText: { fontSize: relativeFontSizes.xs, fontWeight: '_medium' },
  },
  variants: { size: variantOf(fontSizeStyles, 'root') },
});

/** 头像组的部件（createUi / Provider 的 components.AvatarGroup.styles 按它定制） */
export type AvatarGroupPart = (typeof avatarGroupRecipe.parts)[number];

/** 头像组：叠放的头像，超过 max 的折叠成“+N” */
export const AvatarGroup = _component(
  ({ max, total, size, propsMore, propsMoreText, children, ...rest }: AvatarGroupProps) => {
    const lang = useLang();
    AvatarGroupContext.provide({ grouped: true });
    // “+N”和组里的头像一样大、一样叠放：取头像配方（带主题定制）里组内头像的外层样式
    const avatar = useRecipe(avatarRecipe);
    const ui = useComponent(avatarGroupRecipe, () => ({ max }));
    return () => {
      const { options, parts: s } = ui({ size });
      const limit = options.max;
      const avatars = childNodes(children);
      const shown = limit != null && avatars.length > limit ? avatars.slice(0, limit) : avatars;
      const hidden = (total ?? avatars.length) - shown.length;
      return (
        <div {...mergeAttrs<'div'>(s.root, rest, { role: 'group' })}>
          {shown}
          {hidden > 0 && (
            <span
              {...mergeAttrs<'span'>(
                {
                  ...s.more,
                  sx: [avatar({ grouped: true }).root.sx, radiusStyles.full, s.more.sx],
                  'aria-label': lang.avatarMore(hidden),
                },
                propsMore,
                { role: 'img' },
              )}
            >
              <span
                {...mergeAttrs<'span'>(s.moreText, propsMoreText, {
                  'aria-hidden': true,
                })}
              >
                +{hidden}
              </span>
            </span>
          )}
        </div>
      );
    };
  },
);
