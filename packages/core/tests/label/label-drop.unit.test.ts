import { describe, expect, it } from 'vitest';

import { toLabelMove, toLabelRows } from '../../src/label/label';
import { gardenId, homeId, toTag, workId } from '../_fixtures/label/labels';

const callsId = 'a1b2c3d4-0000-4000-8000-000000000007';

const otherRows = toLabelRows({
  labels: [
    toTag(homeId, 'Home'),
    toTag(gardenId, 'Garden', { parentId: homeId }),
    toTag(workId, 'Work'),
  ],
  kind: 'tag',
  collapsedIds: [],
});

describe('the move that a drop asks for', () => {
  it('puts Calls first inside Garden when it is dropped onto Garden', () => {
    const drop = { id: callsId, index: 2, level: 3, intoId: gardenId };

    expect(toLabelMove(otherRows, drop)).toEqual({
      id: callsId,
      parentId: gardenId,
      afterId: null,
    });
  });

  it('puts Calls first in the list when it is dropped above every tag', () => {
    const drop = { id: callsId, index: 0, level: 1, intoId: null };

    expect(toLabelMove(otherRows, drop)).toEqual({ id: callsId, parentId: null, afterId: null });
  });

  it('puts Calls first inside Home when it is dropped below Home on the second level', () => {
    const drop = { id: callsId, index: 1, level: 2, intoId: null };

    expect(toLabelMove(otherRows, drop)).toEqual({ id: callsId, parentId: homeId, afterId: null });
  });

  it('puts Calls after Garden, inside Home, when it is dropped below Garden on the second level', () => {
    const drop = { id: callsId, index: 2, level: 2, intoId: null };

    expect(toLabelMove(otherRows, drop)).toEqual({
      id: callsId,
      parentId: homeId,
      afterId: gardenId,
    });
  });

  it('puts Calls after Home, out of every tag, when it is dropped below Garden on the first level', () => {
    const drop = { id: callsId, index: 2, level: 1, intoId: null };

    expect(toLabelMove(otherRows, drop)).toEqual({ id: callsId, parentId: null, afterId: homeId });
  });
});
