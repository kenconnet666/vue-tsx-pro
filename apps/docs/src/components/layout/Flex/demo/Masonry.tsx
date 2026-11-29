// 高矮不一的便签：各栏各自往下排，不按行对齐，不留大块空白；窄到放不下两栏时只有一栏
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Card, ColumnsItem, Columns, Flex, Small, Strong, Text } from '@zerodep-dev/vue-tsx-pro-ui';

const notes = [
  { title: '周会', body: '确认下周的发版范围。', owner: '王芳' },
  {
    title: '机柜导轨',
    body: '第二供应商的样品已到，尺寸与现用的差 2mm，需要结构组评估是否改托架；评估前不下批量订单。',
    owner: '李强',
  },
  { title: '报销', body: '十一月的差旅单月底前交。', owner: '财务' },
  {
    title: '值班表',
    body: '十二月起改成两人轮值，周末各一人；交接时在群里同步未结工单。',
    owner: '运维',
  },
  { title: '培训', body: '新同事的权限申请走 IT 工单。', owner: '人事' },
  {
    title: '季度复盘',
    body: '各组准备三页以内：目标完成度、两件做得好的、一件要改的。会上不念稿，先看材料再讨论。',
    owner: '张伟',
  },
];

export default _component(() => () => (
  <Columns minColumnWidth="12rem" maxColumns={3} gap="md">
    {notes.map((note) => (
      <ColumnsItem key={note.title}>
        <Card padding="md">
          <Flex direction="column" gap="xs">
            <Strong>{note.title}</Strong>
            <Text size="sm">{note.body}</Text>
            <Small tone="muted">{note.owner}</Small>
          </Flex>
        </Card>
      </ColumnsItem>
    ))}
  </Columns>
));
