// 尺寸、外观与状态：同 NumberField，按钮固定在两边
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Field, Grid, Quantity } from '@zerodep-dev/vue-tsx-pro-ui';

const sizes = ['sm', 'md', 'lg'] as const;

export default _component(() => {
  let value = _state<number | null>(2);
  let guests = _state<number | null>(4);
  let boxes = _state<number | null>(6);

  return () => (
    <Grid minItemWidth="11em" gap="lg">
      {sizes.map((size) => (
        <Field key={size} label={`size="${size}"`}>
          <Quantity _value={value} size={size} />
        </Field>
      ))}
      <Field label="人数" description="1–8 位">
        <Quantity _value={guests} max={8} variant="soft" radius="full" />
      </Field>
      <Field label="箱数" description="按整箱订，每次加减 6">
        <Quantity _value={boxes} min={6} step={6} suffix="箱" />
      </Field>
      <Field label="只读" description="不显示加减按钮">
        <Quantity _value={value} readonly />
      </Field>
      <Field label="不可用">
        <Quantity _value={value} disabled />
      </Field>
    </Grid>
  );
});
