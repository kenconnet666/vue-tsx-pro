// 一块区域里的选择控件统一换风格：勾选、开关、滑块、评分、分段控件各自的 components.X 一起写；控件上显式写的仍然优先
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import {
  Card,
  Checkbox,
  Flex,
  Grid,
  Provider,
  Rating,
  Slider,
  Small,
  Switch,
  ToggleGroup,
  ToggleItem,
  type ComponentsOptions,
} from '@zerodep-dev/vue-tsx-pro-ui';

const brand: ComponentsOptions = {
  // Checkbox、Radio、Switch 共用；kind 只改其中一种（这里是圆角的复选框）
  Choice: {
    defaults: { tone: 'success' },
    variants: { kind: { checkbox: { input: { borderRadius: '_full' } } } },
  },
  Slider: { defaults: { tone: 'success' }, styles: { thumb: { borderRadius: '_sm' } } },
  Rating: { defaults: { tone: 'danger', allowHalf: true } },
  ToggleGroup: {
    styles: { root: { borderRadius: '_full' }, indicator: { borderRadius: '_full' } },
  },
};

const Sample = _component(() => {
  let agreed = _state(true);
  let notify = _state(true);
  let volume = _state(60);
  let score = _state<number | null>(3.5);
  let view = _state<string | null>('week');
  return () => (
    <Flex direction="column" gap="sm">
      <Flex gap="lg" align="center" wrap>
        <Checkbox _checked={agreed}>记住选择</Checkbox>
        <Switch _checked={notify}>通知</Switch>
      </Flex>
      <Slider _value={volume} aria-label="音量" />
      <Flex gap="lg" align="center" wrap>
        <Rating _value={score} aria-label="评分" />
        <ToggleGroup _value={view} aria-label="时间范围" required size="sm">
          <ToggleItem value="day">日</ToggleItem>
          <ToggleItem value="week">周</ToggleItem>
          <ToggleItem value="month">月</ToggleItem>
        </ToggleGroup>
      </Flex>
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
    <Provider components={brand}>
      <Card padding="sm">
        <Flex direction="column" gap="sm">
          <Small tone="muted">Provider 里统一定制</Small>
          <Sample />
        </Flex>
      </Card>
    </Provider>
  </Grid>
));
