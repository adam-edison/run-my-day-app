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

  it('gives an empty message when only a step is selected', () => {
    expect(toGroupDeleteMessage(groups, steps, ['Cool down'])).toBe('');
  });
});
