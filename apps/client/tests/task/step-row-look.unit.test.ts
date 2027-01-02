import { describe, expect, it } from 'vitest';

import { toRowLook } from '../../src/task/step-row-look.helpers';

const round = { groupKey: 'Round', level: 2, isAllowed: true };

const outside = { groupKey: null, level: 0, isAllowed: true };

describe('how a row looks during a drag', () => {
  it('outlines only the inner group that the dragged step goes into', () => {
    const list = { dragged: { key: 'Warm up', target: round } };

    expect(toRowLook({ key: 'Round', outerGroupKeys: ['Set'] }, list).isTarget).toBe(true);
    expect(toRowLook({ key: 'Set', outerGroupKeys: [] }, list).isTarget).toBe(false);
    expect(toRowLook({ key: 'Work', outerGroupKeys: ['Set', 'Round'] }, list).isTarget).toBe(false);
  });

  it('indents the dragged row to the place where it lands', () => {
    const inRound = { dragged: { key: 'Warm up', target: round } };
    const inNoGroup = { dragged: { key: 'Work', target: outside } };

    expect(toRowLook({ key: 'Warm up', outerGroupKeys: [] }, inRound)).toEqual({
      isHeld: true,
      isTarget: false,
      level: 2,
      landingLevel: 2,
    });
    expect(toRowLook({ key: 'Work', outerGroupKeys: ['Round'] }, inNoGroup)).toEqual({
      isHeld: true,
      isTarget: false,
      level: 0,
      landingLevel: 0,
    });
  });

  it('shows no landing place and no outline when the dragged row cannot go there', () => {
    const list = { dragged: { key: 'Set', target: null } };

    expect(toRowLook({ key: 'Set', outerGroupKeys: [] }, list).landingLevel).toBeNull();
    expect(toRowLook({ key: 'Cool down', outerGroupKeys: [] }, list).isTarget).toBe(false);
  });
});
