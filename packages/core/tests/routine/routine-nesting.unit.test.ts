import { describe, expect, it } from 'vitest';

import {
  findSaveProblems,
  findTooLongContainers,
  toContainerTooLongMessage,
} from '../../src/routine/routine-nesting.helpers';

const wipeCounter = {
  task: { groups: [], steps: [{ estimateSeconds: 300, loopCount: 1, groupId: null }] },
};

describe('a routine that would contain itself', () => {
  it('is refused when the routine is its own entry', () => {
    const cleaning = { id: 'cleaning', name: 'Cleaning routine', entries: [wipeCounter] };
    const draft = { ...cleaning, entries: [wipeCounter, { routine: cleaning }] };

    expect(findSaveProblems(draft, [cleaning])).toEqual([
      { rejection: 'containsItself', message: 'A routine cannot contain itself' },
    ]);
  });

  it('refuses Morning inside Cleaning when Morning already contains Cleaning', () => {
    const cleaning = { id: 'cleaning', name: 'Cleaning routine', entries: [wipeCounter] };
    const morning = { id: 'morning', name: 'Morning routine', entries: [{ routine: cleaning }] };
    const draft = { ...cleaning, entries: [wipeCounter, { routine: morning }] };

    expect(findSaveProblems(draft, [cleaning, morning])).toEqual([
      { rejection: 'containsItself', message: 'A routine cannot contain itself' },
    ]);
  });

  it('is refused when it comes back through other routines', () => {
    const cleaning = { id: 'cleaning', name: 'Cleaning routine', entries: [wipeCounter] };
    const morning = { id: 'morning', name: 'Morning routine', entries: [{ routine: cleaning }] };
    const weekday = { id: 'weekday', name: 'Weekday routine', entries: [{ routine: morning }] };
    const draft = { ...cleaning, entries: [wipeCounter, { routine: weekday }] };

    expect(findSaveProblems(draft, [cleaning, morning, weekday])).toEqual([
      { rejection: 'containsItself', message: 'A routine cannot contain itself' },
    ]);
  });

  it('is not refused when the inner routines lead elsewhere', () => {
    const cleaning = { id: 'cleaning', name: 'Cleaning routine', entries: [wipeCounter] };
    const draft = { id: 'morning', name: 'Morning routine', entries: [{ routine: cleaning }] };

    expect(findSaveProblems(draft, [cleaning])).toEqual([]);
  });
});

describe('routines that would pass 24 hours through a routine inside them', () => {
  it('names the routine that holds the changed routine and would be too long', () => {
    const longTask = {
      task: { groups: [], steps: [{ estimateSeconds: 23 * 3600, loopCount: 1, groupId: null }] },
    };
    const halfHour = {
      task: { groups: [], steps: [{ estimateSeconds: 1800, loopCount: 1, groupId: null }] },
    };
    const hour = {
      task: { groups: [], steps: [{ estimateSeconds: 3600, loopCount: 1, groupId: null }] },
    };
    const short = { id: 'short', name: 'Short routine', entries: [halfHour] };
    const long = { id: 'long', name: 'Long routine', entries: [longTask, { routine: short }] };
    const other = { id: 'other', name: 'Other routine', entries: [{ routine: short }] };
    const draft = { ...short, entries: [halfHour, hour] };

    const names = findTooLongContainers(draft, [short, long, other]);

    expect(toContainerTooLongMessage(names)).toBe('Long routine would be longer than 24 hours.');
  });

  it('accepts a change that keeps every routine holding it within 24 hours', () => {
    const longTask = {
      task: { groups: [], steps: [{ estimateSeconds: 23 * 3600, loopCount: 1, groupId: null }] },
    };
    const halfHour = {
      task: { groups: [], steps: [{ estimateSeconds: 1800, loopCount: 1, groupId: null }] },
    };
    const short = { id: 'short', name: 'Short routine', entries: [halfHour] };
    const long = { id: 'long', name: 'Long routine', entries: [longTask, { routine: short }] };
    const draft = { ...short, entries: [halfHour, halfHour] };

    expect(findTooLongContainers(draft, [short, long])).toEqual([]);
  });

  it('joins the names of several routines that would be too long', () => {
    expect(toContainerTooLongMessage(['Long routine', 'Day routine'])).toBe(
      'Long routine and Day routine would be longer than 24 hours.'
    );
  });
});

describe('an included routine that would include another routine', () => {
  it('saves Cleaning inside Morning', () => {
    const cleaning = { id: 'cleaning', name: 'Cleaning routine', entries: [wipeCounter] };
    const draft = { id: 'morning', name: 'Morning routine', entries: [{ routine: cleaning }] };

    expect(findSaveProblems(draft, [cleaning, draft])).toEqual([]);
  });

  it('refuses Kitchen inside Cleaning, because Cleaning is included in Morning', () => {
    const kitchen = { id: 'kitchen', name: 'Kitchen routine', entries: [wipeCounter] };
    const cleaning = { id: 'cleaning', name: 'Cleaning routine', entries: [wipeCounter] };
    const morning = { id: 'morning', name: 'Morning routine', entries: [{ routine: cleaning }] };
    const draft = { ...cleaning, entries: [wipeCounter, { routine: kitchen }] };

    expect(findSaveProblems(draft, [kitchen, cleaning, morning])).toEqual([
      { rejection: 'tooDeep', message: 'An included routine cannot include another routine' },
    ]);
  });

  it('refuses Morning inside Day, because Morning includes Cleaning', () => {
    const cleaning = { id: 'cleaning', name: 'Cleaning routine', entries: [wipeCounter] };
    const morning = { id: 'morning', name: 'Morning routine', entries: [{ routine: cleaning }] };
    const draft = { id: 'day', name: 'Day routine', entries: [{ routine: morning }] };

    expect(findSaveProblems(draft, [cleaning, morning])).toEqual([
      { rejection: 'tooDeep', message: 'An included routine cannot include another routine' },
    ]);
  });
});
