import { describe, expect, it } from 'vitest';

import { findBlocksOfTitle, findNameRefusals, toBlockUpdate } from '../../src/block/block';
import { toTestBlock } from '../_fixtures/block/test-block';

describe('the block of an event title', () => {
  it.each(['Morning', 'morning', ' MORNING '])('is "Morning" for the title "%s"', title => {
    const morning = toTestBlock('Morning');

    const found = findBlocksOfTitle([toTestBlock('Evening'), morning], title);

    expect(found).toEqual([morning]);
  });

  it('is no block for the title "Mornings"', () => {
    const found = findBlocksOfTitle([toTestBlock('Morning')], 'Mornings');

    expect(found).toEqual([]);
  });

  it('is never an archived block', () => {
    const morning = toTestBlock('Morning', { isArchived: true });

    const found = findBlocksOfTitle([morning], 'Morning');

    expect(found).toEqual([]);
  });
});

describe('a block name that is used once', () => {
  it('refuses a new block " MORNING ", and names the block "Morning"', () => {
    const refusals = findNameRefusals([toTestBlock('Morning')], { name: ' MORNING ' });

    expect(refusals).toEqual([{ rejection: 'nameTaken', takenName: 'Morning' }]);
  });

  it('refuses "sleep" for a new, renamed, or restored block, because the app has its own', () => {
    const evening = toTestBlock('Evening');
    const archived = toTestBlock('Sleep', { isArchived: true });

    const added = findNameRefusals([], { name: ' sleep ' });
    const renamed = toBlockUpdate({ id: evening.id, name: 'SLEEP' }, [evening]);
    const restored = findNameRefusals([archived], archived);

    const refusal = { rejection: 'nameTaken', takenName: 'Sleep' };
    expect(added).toEqual([refusal]);
    expect(renamed).toEqual({ type: 'refused', refusal });
    expect(restored).toEqual([refusal]);
  });

  it('still changes the buffer of a block that has the name "Sleep" from before', () => {
    const sleep = toTestBlock('Sleep');

    const result = toBlockUpdate({ id: sleep.id, name: 'Sleep', bufferMinutes: 5 }, [sleep]);

    expect(result).toMatchObject({ type: 'update', update: { bufferMinutes: 5 } });
  });

  it('refuses to rename "Evening" to "morning"', () => {
    const evening = toTestBlock('Evening');

    const result = toBlockUpdate({ id: evening.id, name: 'morning' }, [
      toTestBlock('Morning'),
      evening,
    ]);

    expect(result).toEqual({
      type: 'refused',
      refusal: { rejection: 'nameTaken', takenName: 'Morning' },
    });
  });

  it('lets "morning" become "Morning"', () => {
    const morning = toTestBlock('morning');

    const result = toBlockUpdate({ id: morning.id, name: 'Morning' }, [morning]);

    expect(result).toMatchObject({ type: 'update', update: { name: 'Morning' } });
  });

  it('lets a new block take the name of an archived block', () => {
    const archived = toTestBlock('Morning', { isArchived: true });

    const refusals = findNameRefusals([archived], { name: 'Morning' });

    expect(refusals).toEqual([]);
  });

  it('refuses the archived "Morning" while another block has its name', () => {
    const archived = toTestBlock('Morning', { isArchived: true });

    const refusals = findNameRefusals([archived, toTestBlock('Morning')], archived);

    expect(refusals).toEqual([{ rejection: 'nameTaken', takenName: 'Morning' }]);
  });
});
