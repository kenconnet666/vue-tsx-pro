// 只有一处不同：用 useMounted，不必把整块包进 ClientOnly。挂载前按服务端的结果画（“检测中”），
// 水合时两边一致；挂载后换成浏览器里的结果，标签与布局不动
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Badge, Descriptions, useMounted } from '@zerodep-dev/vue-tsx-pro-ui';

const features = [
  ['视图过渡', () => 'startViewTransition' in document],
  ['剪贴板写入', () => typeof navigator.clipboard?.writeText === 'function'],
  ['分享面板', () => typeof navigator.share === 'function'],
] as const;

export default _component(() => {
  const mounted = useMounted();
  return () => (
    <Descriptions
      items={features.map(([label, supported]) => ({
        label,
        value: !mounted.value ? (
          <Badge>检测中</Badge>
        ) : supported() ? (
          <Badge tone="success">支持</Badge>
        ) : (
          <Badge tone="warning">不支持</Badge>
        ),
      }))}
    />
  );
});
