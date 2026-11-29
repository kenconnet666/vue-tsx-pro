// 一块区域里的输入框统一换外观：文本框、数字框、下拉、验证码共用输入框的外壳，一起跟着变；框上显式写的仍然优先
import { Search } from '@lucide/icons';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import {
  Card,
  Field,
  Flex,
  Grid,
  NumberField,
  OtpField,
  Provider,
  Select,
  Small,
  TextField,
  type ComponentsOptions,
} from '@zerodep-dev/vue-tsx-pro-ui';

const rounded: ComponentsOptions = {
  Input: {
    // 默认值：样式、圆角、字号档位
    defaults: { variant: 'soft', radius: 'full' },
    // 追加在外壳各部件自己的样式之后：前置图标用强调色
    styles: { icon: { color: '_accentText' } },
  },
};

const Sample = _component(() => {
  let keyword = _state('');
  let count = _state<number | null>(3);
  let city = _state<string | null>('上海');
  return () => (
    <Flex direction="column" gap="sm">
      <TextField _value={keyword} icon={Search} placeholder="搜索" aria-label="搜索" />
      <Grid columns={2} gap="sm">
        <NumberField _value={count} min={1} aria-label="数量" />
        <Select items={['北京', '上海', '广州']} _value={city} aria-label="城市" />
      </Grid>
      <OtpField length={4} aria-label="验证码" />
      <Field label="显式写的优先">
        <TextField _value="radius=md" radius="md" />
      </Field>
    </Flex>
  );
});

export default _component(() => () => (
  <Grid minItemWidth="16rem" gap="md">
    <Card padding="sm">
      <Flex direction="column" gap="sm">
        <Small tone="muted">默认</Small>
        <Sample />
      </Flex>
    </Card>
    <Provider components={rounded}>
      <Card padding="sm">
        <Flex direction="column" gap="sm">
          <Small tone="muted">Provider 的 components.Input</Small>
          <Sample />
        </Flex>
      </Card>
    </Provider>
  </Grid>
));
