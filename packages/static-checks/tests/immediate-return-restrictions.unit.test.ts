import { describe, expect, it } from 'vitest';

import { functionConfigs } from '../src/function-restrictions';
import { createFileFixer, createFileMessageLister } from './_fixtures/lint-results';

const listMessages = createFileMessageLister(functionConfigs);
const fixFile = createFileFixer(functionConfigs);

describe('no-immediate-return-of-variable', () => {
  it('reports a single-name const used only by the next return', () => {
    const code = 'function run() { const result = load(); return result; }';
    const message = 'Return the initializer directly instead of declaring a variable for it.';

    const messages = listMessages(code, 'packages/core/tests/example.unit.test.ts');

    expect(messages).toEqual([message]);
  });

  it('allows other declarations, annotations, extra references, and other return expressions', () => {
    const examples = [
      'let result = load(); return result;',
      'const { result } = load(); return result;',
      'const result = load(), other = 0; return result;',
      'const result: Result = load(); return result;',
      'const result = load(() => result); return result;',
      'const result = load(); inspect(result); return result;',
      'const result = load(); return convert(result);',
      'const result = await load(); return new Outcome(result);',
      'const result = load(); if (ready) return result;',
      'const result = load(); { const result = 0; inspect(result); } return result;',
    ];
    for (const code of examples) {
      const messages = listMessages(
        `async function run() { ${code} }`,
        'packages/core/src/example.ts'
      );
      expect.soft(messages, code).toEqual([]);
    }
  });

  it('returns a call or awaited call directly', () => {
    const code = 'async function run() {\n  const result = await load();\n\n  return result;\n}\n';
    const expected = 'async function run() {\n  return await load();\n}\n';

    const result = fixFile(code, 'packages/core/src/example.ts');

    expect(result).toEqual({ fixed: true, messages: [], output: expected });
  });

  it('keeps parentheses that protect a multiline initializer from automatic semicolon insertion', () => {
    const code = [
      'function run() {',
      '  const result = (',
      '    left || right',
      '  );',
      '  return result;',
      '}',
    ].join('\n');
    const expected = 'function run() {\n  return (\n    left || right\n  );\n}';

    const result = fixFile(code, 'packages/core/src/example.ts');

    expect(result).toEqual({ fixed: true, messages: [], output: expected });
  });

  it('leaves an inferred function name for a manual rewrite', () => {
    const code = 'function run() { const result = () => 1; return result; }';
    const message = 'Return the initializer directly instead of declaring a variable for it.';

    const result = fixFile(code, 'packages/core/src/example.ts');

    expect(result.fixed).toBe(false);
    expect(result.output).toBe(code);
    expect(result.messages).toEqual([expect.objectContaining({ message })]);
  });
});
