import { describe, expect, it } from 'vitest';

import {
  createStagedRepository,
  runHookWithRewrite,
} from '../_fixtures/secret-values/secret-value-check';

const VALUE = 'plainly-fake-value';
const SETTINGS = { dev: { API_TOKEN: VALUE } };

describe('secret check of files that formatting changed', () => {
  describe('when formatting writes a Doppler value into a staged file', () => {
    it('blocks the commit', async () => {
      const folder = await createStagedRepository({ 'a.txt': 'clean\n' });
      const rewrite = { rewrittenText: VALUE, settings: SETTINGS };
      const result = await runHookWithRewrite(folder, rewrite);
      expect(result).toEqual({
        status: 1,
        output: expect.stringContaining('a.txt:1: contains the value of API_TOKEN'),
      });
    });
  });
});
