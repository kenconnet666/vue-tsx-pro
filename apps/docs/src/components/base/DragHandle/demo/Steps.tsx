// 自己排的可拖动列表：每行前面一个 DragHandle，拖动与键盘交给 useSortable 的 handleProps
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import {
  Card,
  DragHandle,
  Flex,
  FlexOrderedList,
  Text,
  useLang,
  useSortable,
  VisuallyHidden,
} from '@zerodep-dev/vue-tsx-pro-ui';

export default _component(() => {
  const lang = useLang();
  let steps = _state(['提交申请', '部门审批', '采购询价', '合同签订', '到货验收']);
  // ref 在组件上拿到的是实例，useSortable 自己取它的元素
  let list = _state.raw<unknown>(null);
  const sortable = useSortable({
    items: () => steps,
    getKey: (step) => step,
    getLabel: (step) => step,
    onChange: (next) => (steps = next),
    container: () => list,
  });
  return () => (
    <>
      <FlexOrderedList ref={_toRef(list)} direction="column" gap="xs">
        {steps.map((step, index) => (
          <li key={step} {...sortable.itemProps(step)}>
            <Card padding="xs">
              <Flex align="center" gap="sm">
                <DragHandle label={lang.sortableHandle(step)} {...sortable.handleProps(step)} />
                <Text tone="muted" numeric>
                  {index + 1}
                </Text>
                <Text>{step}</Text>
              </Flex>
            </Card>
          </li>
        ))}
      </FlexOrderedList>
      <VisuallyHidden id={sortable.instructionsId}>{lang.sortableInstructions}</VisuallyHidden>
      <VisuallyHidden aria-live="assertive">{sortable.announcement}</VisuallyHidden>
    </>
  );
});
