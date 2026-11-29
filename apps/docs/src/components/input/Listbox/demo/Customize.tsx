// 一块区域里的选项列表统一换样子：Listbox 与 Select、Combobox、Cascader 的下拉列表都跟着 components.Listbox
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import {
  Card,
  Flex,
  Grid,
  Listbox,
  Provider,
  Small,
  type ComponentsOptions,
  type ListboxOption,
} from '@zerodep-dev/vue-tsx-pro-ui';

const plans: ListboxOption[] = [
  { value: 'free', label: '免费版', group: '个人' },
  { value: 'pro', label: '专业版', group: '个人' },
  { value: 'team', label: '团队版', group: '企业' },
  { value: 'custom', label: '私有部署', group: '企业' },
];

const rounded: ComponentsOptions = {
  Listbox: {
    // 追加在各部件自己的样式之后：胶囊形的选项、已选的浅底、成功色的勾、强调色的分组标题
    styles: {
      option: {
        borderRadius: '_full',
        paddingInline: '_md',
        backgroundColor: { default: null, _selected: '_accentSoft' },
      },
      check: { color: '_success' },
      groupLabel: { color: '_accentText' },
    },
  },
};

const Sample = _component(() => {
  let plan = _state<string | null>('pro');
  return () => <Listbox items={plans} _value={plan} aria-label="套餐" />;
});

export default _component(() => () => (
  <Grid minItemWidth="14rem" gap="md">
    <Card padding="sm">
      <Flex direction="column" gap="sm">
        <Small tone="muted">默认</Small>
        <Sample />
      </Flex>
    </Card>
    <Provider components={rounded}>
      <Card padding="sm">
        <Flex direction="column" gap="sm">
          <Small tone="muted">Provider 里统一定制</Small>
          <Sample />
        </Flex>
      </Card>
    </Provider>
  </Grid>
));
