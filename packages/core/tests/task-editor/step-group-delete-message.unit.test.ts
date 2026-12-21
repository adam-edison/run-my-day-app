import { describe, expect, it } from 'vitest';

import { toGroupedStep } from '../_fixtures/task-editor/grouped-step';
import { toGroupDeleteMessage } from '../../src/task-editor/task-editor';

const groups = [
  { key: 'round', name: 'Round', loopCount: 8, position: 0 },
  { key: 'stretch', name: 'Stretch', loopCount: 2, position: 0 },
];
const steps = [
  toGroupedStep('Work', 'round'),
  toGroupedStep('Rest', 'round'),
  toGroupedStep('Reach', 'stretch'),
  toGroupedStep('Cool down', null),
];

describe('group delete message', () => {
  it('names the group Round and its 2 steps', () => {
    expect(toGroupDeleteMessage(groups, steps, ['round'])).toBe(
      'Delete the group "Round" and its 2 steps?'
    );
  });

  it('says its 1 step for the group Stretch', () => {
    expect(toGroupDeleteMessage(groups, steps, ['stretch'])).toBe(
      'Delete the group "Stretch" and its 1 step?'
    );
  });

  it('counts both groups and their 3 steps', () => {
    expect(toGroupDeleteMessage(groups, steps, ['round', 'stretch', 'Work'])).toBe(
      'Delete 2 groups and their 3 steps?'
    );
  });

  it('counts 1 step for two groups when one of them is empty', () => {
    const empty = { key: 'empty', name: 'Empty', loopCount: 1, position: 0 };

    expect(toGroupDeleteMessage([...groups, empty], steps, ['stretch', 'empty'])).toBe(
      'Delete 2 groups and their 1 step?'
    );
  });

  it('counts the plain step that goes with the group Round', () => {
    expect(toGroupDeleteMessage(groups, steps, ['round', 'Cool down'])).toBe(
      'Delete the group "Round", its 2 steps, and 1 other step?'
    );
  });

  it('counts a step of another group that goes with the group Stretch', () => {
    expect(toGroupDeleteMessage(groups, steps, ['stretch', 'Work', 'Cool down'])).toBe(
      'Delete the group "Stretch", its 1 step, and 2 other steps?'
    );
  });

  it('gives an empty message for an empty group', () => {
    const empty = { key: 'empty', name: 'Empty', loopCount: 8, position: 0 };

    expect(toGroupDeleteMessage([empty], steps, ['empty'])).toBe('');
  });

  it('gives an empty message when only a step is selected', () => {
    expect(toGroupDeleteMessage(groups, steps, ['Cool down'])).toBe('');
  });
});
