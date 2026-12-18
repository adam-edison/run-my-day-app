import { describe, expect, it } from 'vitest';
import { changesStartUp } from './startup-changes.mts';

describe('changesStartUp', () => {
  it('reports a change to start-copy.mts as a start-up change', () => {
    expect(changesStartUp(['.agents/skills/hand-test-checklist/start-copy.mts'])).toBe(true);
  });

  it('reports a change under apps/server/tests/_fixtures/ as a start-up change', () => {
    const changedFiles = [
      'apps/server/tests/_fixtures/server-child.ts',
      'apps/client/src/App.tsx',
    ];
    expect(changesStartUp(changedFiles)).toBe(true);
  });

  it('reports no start-up change for unrelated files', () => {
    const changedFiles = [
      'apps/client/src/App.tsx',
      '.agents/skills/hand-test-checklist/update-copies.mts',
    ];
    expect(changesStartUp(changedFiles)).toBe(false);
  });

  it('reports no start-up change for an empty list', () => {
    expect(changesStartUp([])).toBe(false);
  });
});
