// 一块区域里的图标统一换线宽与颜色：按钮、标记、菜单里的图标也跟着变；图标上显式写的仍然优先
import { Bell, Check, Download, Settings, Star } from '@lucide/icons';
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import {
  Badge,
  Button,
  Card,
  Flex,
  Grid,
  Icon,
  Provider,
  Small,
  type ComponentsOptions,
} from '@zerodep-dev/vue-tsx-pro-ui';

const thin: ComponentsOptions = {
  Icon: {
    // 默认值：线宽、尺寸、色调
    defaults: { strokeWidth: 1.25 },
    // 追加在图标自己的样式之后
    styles: { root: { color: '_accentText' } },
  },
};

const Sample = _component(() => () => (
  <Flex direction="column" gap="sm">
    <Flex gap="md" align="center">
      <Icon icon={Bell} size={24} />
      <Icon icon={Settings} size={24} />
      <Icon icon={Star} size={24} strokeWidth={2.5} />
      <Small tone="muted">最后一个显式写了线宽</Small>
    </Flex>
    <Flex gap="sm" align="center" wrap>
      <Button variant="outline" icon={Download}>
        导出
      </Button>
      <Badge tone="success" icon={Check}>
        已发布
      </Badge>
    </Flex>
  </Flex>
));

export default _component(() => () => (
  <Grid minItemWidth="14rem" gap="md">
    <Card padding="sm">
      <Flex direction="column" gap="sm">
        <Small tone="muted">默认</Small>
        <Sample />
      </Flex>
    </Card>
    <Provider components={thin}>
      <Card padding="sm">
        <Flex direction="column" gap="sm">
          <Small tone="muted">Provider 的 components.Icon</Small>
          <Sample />
        </Flex>
      </Card>
    </Provider>
  </Grid>
));
