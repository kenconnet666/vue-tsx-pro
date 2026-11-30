import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { Code } from '@zerodep-dev/vue-tsx-pro-ui';
import api from 'virtual:api/QuantityProps';
import { ApiReference } from '../../../site/ApiReference';
import { DocPage } from '../../../site/DocPage';
import { Example } from '../../../site/Example';
import { KeyboardReference } from '../../../site/KeyboardReference';
import { ExampleColumn, Examples } from '../../../site/Examples';
import Cart from './demo/Cart.tsx?demo';
import States from './demo/States.tsx?demo';

export const meta = {
  title: 'Quantity 数量',
  description: '减号、数字、加号排成一行的加减器：购物车件数、份数、人数。',
  order: 3,
};

export default _component(() => () => (
  <DocPage wide meta={meta} imports="import { Quantity } from '@zerodep-dev/vue-tsx-pro-ui';">
    <Examples>
      <ExampleColumn>
        <Example id="cart" title="购物车" demo={Cart}>
          默认从 1 起、步长 1（只能是整数），<Code>max</Code>{' '}
          写库存：到了上下限对应的按钮不可用，直接输入超出的数失焦时夹回范围。宽度紧凑，放在列表、表格的一格里不被压窄。
        </Example>
      </ExampleColumn>
      <ExampleColumn>
        <Example id="states" title="尺寸与状态" demo={States}>
          建在 NumberField 上（<Code>stepperPlacement="sides"</Code>）：外观（<Code>size</Code>、
          <Code>variant</Code>、<Code>radius</Code>）、单位（<Code>suffix</Code>
          ）、步长、表单提交都和它一样。要小数、按钮靠在一边时用 NumberField。
        </Example>
      </ExampleColumn>
    </Examples>
    <KeyboardReference
      keys={[
        ['↑ / ↓', '加减一个 step'],
        ['PageUp / PageDown', '加减十个 step'],
        ['Home / End', '到 min / max'],
        ['Enter', '写回输入的数'],
      ]}
    >
      输入框是 role="spinbutton"；两边的按钮不在 Tab 顺序里（键盘用方向键），指针按住时连续加减。
    </KeyboardReference>
    <ApiReference api={api} />
  </DocPage>
));
