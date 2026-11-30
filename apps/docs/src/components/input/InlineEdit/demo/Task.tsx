// 任务卡片里原地改标题与备注：点一下就地编辑，回车保存、Esc 取消；备注是多行的，Ctrl / ⌘ + Enter 保存
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Card, Flex, InlineEdit, Text } from '@zerodep-dev/vue-tsx-pro-ui';

export default _component(() => {
  let title = _state('核对供应商报价');
  let note = _state('');
  return () => (
    <Card>
      <Flex direction="column" gap="xs">
        <InlineEdit _value={title} aria-label="任务标题" size="lg" />
        <InlineEdit _value={note} aria-label="备注" placeholder="添加备注" multiline />
        <Text size="sm" tone="muted">
          当前标题：{title}
        </Text>
      </Flex>
    </Card>
  );
});
