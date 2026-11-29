import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Code } from '@zerodep-dev/vue-tsx-pro-ui';
import { DocSection, TextTable } from '@zerodep-dev/vue-tsx-pro-ui/docs-kit';
import api from 'virtual:api/ClientOnlyProps';
import { ApiReference } from '../../../site/ApiReference';
import { DocPage } from '../../../site/DocPage';
import { Example } from '../../../site/Example';
import { ExampleColumn, Examples } from '../../../site/Examples';
import Detect from './demo/Detect.tsx?demo';
import LocalTime from './demo/LocalTime.tsx?demo';

export const meta = {
  title: 'ClientOnly 只在浏览器里渲染',
  description:
    '服务端渲染与水合时画占位，挂载后才画内容：给依赖此刻、本机设置或要先量尺寸的内容用，免得服务端与浏览器的结果对不上。',
  order: 30,
};

/** 三种办法各自适合什么 */
const choices = [
  [
    'ClientOnly',
    '整块内容只在浏览器里有意义：此刻、本机时区、canvas、按量出的尺寸排版',
    '服务端画 fallback（做成同样大小的骨架，挂载时不跳）',
  ],
  [
    'useMounted',
    '只有一处不同：一个字、一个属性、某个 API 支不支持',
    '组件照常渲染，挂载前按服务端的结果画',
  ],
  [
    'isHydrating',
    '初始状态要读本机：存下来的值、媒体查询',
    '水合时先用服务端的值，挂载后换成真实的；客户端渲染时直接用真实值',
  ],
] as const;

export default _component(() => () => (
  <DocPage
    wide
    meta={meta}
    imports="import { ClientOnly, useMounted, isHydrating } from '@zerodep-dev/vue-tsx-pro-ui';"
  >
    <Examples>
      <ExampleColumn>
        <Example id="local-time" title="本机的时间与时区" demo={LocalTime}>
          服务端渲染时不知道访客的时区、语言和此刻，画出来的与浏览器的不一样，水合时会对不上。包在{' '}
          <Code>ClientOnly</Code> 里：服务端与水合时画 <Code>fallback</Code>
          （默认什么都不画，这里是同样行数的骨架，挂载时不跳），挂载后才画
          children。没有服务端渲染的应用里，它只是晚一拍画出内容。
        </Example>
      </ExampleColumn>
      <ExampleColumn>
        <Example id="mounted" title="只有一处不同" demo={Detect}>
          一个字、一个属性要看浏览器时用 <Code>useMounted</Code>
          ：挂载前按服务端的结果画（这里是“检测中”）， 挂载后换成浏览器里的结果；整块不必包进
          ClientOnly，标签与布局从一开始就在。
        </Example>
      </ExampleColumn>
    </Examples>
    <DocSection id="choose" title="该用哪一个">
      <TextTable
        head={['办法', '适合', '挂载前画什么']}
        rows={choices}
        aria-label="三种办法的对照"
      />
    </DocSection>
    <ApiReference api={api} />
  </DocPage>
));
