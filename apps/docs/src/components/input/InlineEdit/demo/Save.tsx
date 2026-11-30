// 保存要请求后端：onSave 返回 Promise，等待时转圈；返回一段文字时留在编辑状态并写出原因（这里重名时不让存）
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Flex, InlineEdit, Text } from '@zerodep-dev/vue-tsx-pro-ui';

const taken = ['华东仓', '华南仓'];

export default _component(() => {
  let name = _state('西南仓');
  async function save(next: string) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    if (!next.trim()) return '名称不能为空';
    if (taken.includes(next)) return `已经有叫“${next}”的仓库了`;
  }
  return () => (
    <Flex direction="column" gap="xs">
      <Text size="sm" tone="muted">
        仓库名称（试试改成“华东仓”）
      </Text>
      <InlineEdit _value={name} aria-label="仓库名称" onSave={save} />
    </Flex>
  );
});
