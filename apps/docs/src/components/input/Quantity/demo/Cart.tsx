// 购物车：每行一个数量，上限是库存；合计跟着变
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import {
  Flex,
  ItemList,
  ItemListItem,
  Quantity,
  Strong,
  Text,
  useFormat,
} from '@zerodep-dev/vue-tsx-pro-ui';

const products = [
  { id: 'cable', name: '线束卡箍', spec: 'DWG-1052 · 尼龙 PA66', price: 3.2, stock: 500 },
  { id: 'relay', name: '汽车继电器', spec: '12V 40A · 四脚', price: 18.5, stock: 12 },
  { id: 'fuse', name: '片式保险丝盒', spec: '中号 · 10 位', price: 46, stock: 3 },
];

export default _component(() => {
  const format = useFormat();
  let counts = _state<Record<string, number | null>>({ cable: 20, relay: 2, fuse: 1 });
  const money = (value: number) => format.number(value, { style: 'currency', currency: 'CNY' });
  const total = () =>
    products.reduce((sum, item) => sum + item.price * (counts[item.id] ?? 0), 0);

  return () => (
    <Flex direction="column" gap="md">
      <ItemList aria-label="购物车">
        {products.map((item) => (
          <ItemListItem
            key={item.id}
            title={item.name}
            description={`${item.spec} · ${money(item.price)} · 库存 ${item.stock}`}
            end={
              <Quantity
                _value={counts[item.id]}
                onUpdate:_value={(next) => (counts[item.id] = next as number | null)}
                max={item.stock}
                size="sm"
                aria-label={`${item.name}的数量`}
              />
            }
          />
        ))}
      </ItemList>
      <Flex justify="end" align="baseline" gap="sm">
        <Text tone="muted">合计</Text>
        <Strong>{money(total())}</Strong>
      </Flex>
    </Flex>
  );
});
