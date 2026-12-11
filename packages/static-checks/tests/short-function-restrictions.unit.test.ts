import { describe, expect, it } from 'vitest';

import { functionConfigs } from '../src/function-restrictions';
import { createFileFixer, createFileMessageLister } from './_fixtures/lint-results';

const listMessages = createFileMessageLister(functionConfigs);
const fixFile = createFileFixer(functionConfigs);

describe('no-blank-lines-in-short-functions', () => {
  it('reports a blank line between statements in short declarations, expressions, arrows, and methods', () => {
    const code = [
      'function declared() {\n  first();\n\n  second();\n}',
      'const expression = function () {\n  first();\n\n  second();\n};',
      'const arrow = () => {\n  first();\n\n  second();\n};',
      'class Example {\n  method() {\n    first();\n\n    second();\n  }\n}',
    ].join('\n');
    const message = 'Remove the blank lines from this function with at most three lines.';

    const messages = listMessages(code, 'packages/core/src/example.ts');

    expect(messages).toEqual([message, message, message, message]);
  });

  it('allows blank lines in a function longer than three lines, even with two statements', () => {
    const code = [
      'function Screen() {',
      '  const form = useForm();',
      '',
      '  return (',
      '    <Form',
      '      title={form.title}',
      '    />',
      '  );',
      '}',
    ].join('\n');

    const messages = listMessages(code, 'apps/client/src/example.tsx');

    expect(messages).toEqual([]);
  });

  it('allows blank lines in the callbacks of describe, it, and test', () => {
    const code = [
      "describe('screen', () => {",
      "  it('shows the title', () => {",
      '    const title = render();',
      '',
      "    expect(title).toBe('Tasks');",
      '  });',
      '',
      "  it.each([1, 2])('counts %s', count => {",
      '    const total = add(count);',
      '',
      '    expect(total).toBe(count);',
      '  });',
      '});',
    ].join('\n');

    const messages = listMessages(code, 'packages/core/tests/example.unit.test.ts');

    expect(messages).toEqual([]);
  });

  it('removes the blank lines between the statements of a short function', () => {
    const code = 'function run() {\n  first();\n\n  second();\n}\n';

    const result = fixFile(code, 'packages/core/src/example.ts');

    expect(result).toEqual({
      fixed: true,
      messages: [],
      output: 'function run() {\n  first();\n  second();\n}\n',
    });
  });
});
