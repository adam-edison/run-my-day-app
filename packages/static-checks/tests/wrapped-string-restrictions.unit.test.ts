import { describe, expect, it } from 'vitest';

import { wrappedStringConfigs } from '../src/wrapped-string-restrictions';
import { createFileMessageLister } from './_fixtures/lint-results';

const listWrappedStringMessages = createFileMessageLister(wrappedStringConfigs);

describe('wrappedStringConfigs', () => {
  it.each([
    { location: 'an object property', code: "const details = { cause:\n  'Wrong role' };" },
    { location: 'a const declaration', code: "const cause =\n  'Wrong role';" },
    { location: 'an assignment', code: "let cause;\ncause =\n  'Wrong role';" },
  ])('reports a wrapped string in $location', ({ code }) => {
    const messages = listWrappedStringMessages(code, 'apps/server/src/main.script.ts');

    expect(messages).toEqual(['Shorten this text so it fits on the same line as its name.']);
  });

  it.each([
    { location: 'a string on the same line as its name', code: "const cause = 'Wrong role';" },
    {
      location: 'a message joined with +',
      code: "const details = { cause:\n  'Wrong ' +\n  'role' };",
    },
  ])('allows $location', ({ code }) => {
    const messages = listWrappedStringMessages(code, 'apps/server/src/main.script.ts');

    expect(messages).toEqual([]);
  });
});
