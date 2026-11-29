// 六种色调 × 六种样式：第一行是样式名，每行开头是色调名
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Button, Grid, Small } from '@zerodep-dev/vue-tsx-pro-ui';

const tones = [
  ['neutral', '取消'],
  ['accent', '确定'],
  ['info', '详情'],
  ['success', '完成'],
  ['warning', '注意'],
  ['danger', '删除'],
] as const;
const variants = ['solid', 'soft', 'surface', 'outline', 'ghost', 'link'] as const;

export default _component(() => () => (
  <Grid columns={variants.length + 1} gap="sm" align="center" justify="start">
    <Small />
    {variants.map((variant) => (
      <Small key={variant} tone="muted">
        {variant}
      </Small>
    ))}
    {tones.map(([tone, label]) => [
      <Small key={tone} tone="muted">
        {tone}
      </Small>,
      ...variants.map((variant) => (
        <Button key={`${tone}-${variant}`} tone={tone} variant={variant}>
          {label}
        </Button>
      )),
    ])}
  </Grid>
));
