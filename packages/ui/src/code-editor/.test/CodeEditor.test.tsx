// CodeEditor：编辑区带名称；双向绑定（编辑写回、父级改值时编辑器跟着变）；只读时不能改、所在的 Field 只读时也是
import { expect, it } from 'vitest';
import { nextTick } from 'vue';
import { mount } from '../../utils/.test/mount';
import { CodeEditor } from '../CodeEditor';
import type { CodeEditorHandle } from '../editor';

it('编辑区带 aria-label；编辑写回 _value，父级改值时编辑器跟着变', async () => {
  let code = _state('const a = 1;');
  let editor: CodeEditorHandle | undefined;
  const root = mount(() => (
    <CodeEditor _value={code} aria-label="脚本" onReady={(handle) => (editor = handle)} />
  ));
  await nextTick();
  const content = root.querySelector('[contenteditable]')!;
  expect(content.getAttribute('aria-label')).toBe('脚本');
  expect(editor!.view.state.doc.toString()).toBe('const a = 1;');

  editor!.edit([{ from: 12, to: 12, insert: ' a++;' }]);
  expect(code).toBe('const a = 1; a++;');

  code = 'let b = 2;';
  await nextTick();
  expect(editor!.view.state.doc.toString()).toBe('let b = 2;');
});

it('只读：编辑器是只读状态（还能选中、复制），切回可编辑时跟着变', async () => {
  let readonly = _state(true);
  let editor: CodeEditorHandle | undefined;
  mount(() => (
    <CodeEditor
      _value="x"
      aria-label="代码"
      readonly={readonly}
      onReady={(handle) => (editor = handle)}
    />
  ));
  await nextTick();
  expect(editor!.view.state.readOnly).toBe(true);
  readonly = false;
  await nextTick();
  expect(editor!.view.state.readOnly).toBe(false);
});
