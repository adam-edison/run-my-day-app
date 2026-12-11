import { describe, expect, it } from 'vitest';

import { longStringLineConfigs } from '../src/long-string-line-restrictions';
import { createFileMessageLister } from './_fixtures/lint-results';

const listMessages = createFileMessageLister(longStringLineConfigs);
const LONG_TEXT = 'x'.repeat(100);
const MESSAGE = 'Split this string into pieces joined with + so its line fits in 100 characters.';

describe('longStringLineConfigs', () => {
  it.each([
    { location: 'a string in code', code: `const message = '${LONG_TEXT}';` },
    { location: 'a log message', code: `logInfo('${LONG_TEXT}');` },
    { location: 'a template without expressions', code: `const message = \`${LONG_TEXT}\`;` },
    { location: 'a multiline template', code: `const message = \`first\n ${LONG_TEXT}\nlast\`;` },
    { location: 'a later test argument', code: `it('title', '${LONG_TEXT}');` },
    { location: 'a test factory argument', code: `it.each('${LONG_TEXT}')('title', run);` },
    { location: 'a dynamic import argument', code: `import('${LONG_TEXT}');` },
    { location: 'a string on a 101-character line', code: `const text = '${'x'.repeat(85)}';` },
  ])('reports $location', ({ code }) => {
    expect(listMessages(code, 'apps/server/src/main.script.ts')).toEqual([MESSAGE]);
  });

  it.each([
    { location: 'an import path', code: `import '${LONG_TEXT}';` },
    { location: 'an import equals path', code: `import task = require('${LONG_TEXT}');` },
    { location: 'a named export path', code: `export { task } from '${LONG_TEXT}';` },
    { location: 'a wildcard export path', code: `export * from '${LONG_TEXT}';` },
    { location: 'an it title', code: `it('${LONG_TEXT}', run);` },
    { location: 'a describe.skip title', code: `describe.skip('${LONG_TEXT}', run);` },
    { location: 'a test.only title', code: `test.only(\`${LONG_TEXT}\`, run);` },
    { location: 'an it.each title', code: `it.each([1])('${LONG_TEXT}', run);` },
    { location: 'a tagged it.each title', code: `it.each\`value\`(\n  '${LONG_TEXT}', run);` },
    { location: 'a template with an expression', code: `const message = \`${LONG_TEXT}\${id}\`;` },
    {
      location: 'a string split with +',
      code: `const message = 'first ' +\n  '${'x'.repeat(80)}';`,
    },
    { location: 'a string on a 100-character line', code: `const text = '${'x'.repeat(84)}';` },
  ])('allows $location', ({ code }) => {
    expect(listMessages(code, 'apps/server/tests/tasks.unit.test.ts')).toEqual([]);
  });

  it.each(['ts', 'tsx', 'mts', 'cts'])('checks .%s files', extension => {
    const code = `const message = '${LONG_TEXT}';`;

    expect(listMessages(code, `tools/sample.config.${extension}`)).toEqual([MESSAGE]);
  });
});
