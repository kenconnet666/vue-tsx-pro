// 平移缩放的一块内容配上缩放按钮：usePanZoom 管拖动、滚轮与手势，ZoomControls 给键盘与读屏一个入口
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Avatar, Card, Flex, Grid, usePanZoom, ZoomControls } from '@zerodep-dev/vue-tsx-pro-ui';
import { mergeProps, shallowRef } from 'vue';

const people = ['林小满', '周明远', '陈思雨', '王建国', '赵一凡', '孙悦', '李想', '吴佳', '郑一鸣'];

export default _component(() => {
  // ref 在组件上拿到的是实例，usePanZoom 自己取它的元素
  const viewport = shallowRef<unknown>(null);
  const view = usePanZoom({ viewport: () => viewport.value, min: 0.5, max: 3 });
  return () => (
    <Flex direction="column" gap="sm">
      <Card
        {...mergeProps(view.viewportProps, { style: { height: '14rem' } })}
        ref={viewport}
        role="region"
        aria-label="头像预览"
        tabindex={0}
        variant="outline"
        padding="none"
      >
        <Grid
          columns={3}
          gap="md"
          style={{ padding: '1.5rem', transform: view.transform, transformOrigin: '0 0' }}
        >
          {people.map((name) => (
            <Avatar key={name} name={name} size="lg" />
          ))}
        </Grid>
      </Card>
      <ZoomControls
        scale={view.scale}
        canZoomIn={view.scale < 3}
        canZoomOut={view.scale > 0.5}
        onZoomIn={() => view.zoomIn()}
        onZoomOut={() => view.zoomOut()}
        onReset={() => view.zoomTo(1)}
        onFit={() => view.reset()}
      />
    </Flex>
  );
});
