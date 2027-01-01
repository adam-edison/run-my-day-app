import { describe, expect, it } from 'vitest';

import { toPlaceAt, toPlacesOnTheWay, toStep } from '../_fixtures/task/drop-places';

const set = { key: 'Set', name: 'Set', loopCount: 3, position: 1 };
const round = { key: 'Round', name: 'Round', loopCount: 8, position: 1, parentGroupId: 'Set' };
const coolDown = { key: 'Cool down', name: 'Cool down', loopCount: 1, position: 4 };

const training = {
  groups: [set, round, coolDown],
  steps: [
    toStep('Warm up', null),
    toStep('Work', 'Round'),
    toStep('Rest', 'Round'),
    toStep('Set break', 'Set'),
    toStep('Walk slowly', 'Cool down'),
    toStep('Stretch', 'Cool down'),
  ],
  openGroupKeys: ['Set', 'Round', 'Cool down'],
};

describe('where a dragged step lands', () => {
  it('changes places with a step when its middle passes the middle of that step, down and up', () => {
    const steps = [toStep('Sweep', null), toStep('Dishes', null), toStep('Floor', null)];
    const dragged = { steps, groups: [], openGroupKeys: [], key: 'Dishes' };

    expect(toPlaceAt(dragged, 42)).toBe('below Sweep, in no group');
    expect(toPlaceAt(dragged, 43)).toBe('below Floor, in no group');
    expect(toPlaceAt(dragged, -42)).toBe('below Sweep, in no group');
    expect(toPlaceAt(dragged, -43)).toBe('below nothing, in no group');
  });

  it('visits every place of every group when you drag the first step all the way down', () => {
    const places = toPlacesOnTheWay({ ...training, key: 'Warm up' }, 500);

    expect(places.map(({ place }) => place)).toEqual([
      'below nothing, in no group',
      'below Set, in Set',
      'below Round, in Round',
      'below Work, in Round',
      'below Rest, in Round',
      'below Round:end, in Set',
      'below Set break, in Set',
      'below Set:end, in no group',
      'below Cool down, in Cool down',
      'below Walk slowly, in Cool down',
      'below Stretch, in Cool down',
      'below Cool down:end, in no group',
    ]);
  });

  it('visits every place of every group when you drag the last step all the way up', () => {
    const places = toPlacesOnTheWay({ ...training, key: 'Stretch' }, -500);

    expect(places.map(({ place }) => place)).toEqual([
      'below Walk slowly, in Cool down',
      'below Cool down, in Cool down',
      'below Set:end, in no group',
      'below Set break, in Set',
      'below Round:end, in Set',
      'below Rest, in Round',
      'below Work, in Round',
      'below Round, in Round',
      'below Set, in Set',
      'below Warm up, in no group',
      'below nothing, in no group',
    ]);
  });

  it('gives every place at least 20 pixels of the way, down and up', () => {
    const down = toPlacesOnTheWay({ ...training, key: 'Warm up' }, 500);
    const up = toPlacesOnTheWay({ ...training, key: 'Stretch' }, -500);

    expect(Math.min(...down.map(({ pixels }) => pixels))).toBeGreaterThanOrEqual(20);
    expect(Math.min(...up.map(({ pixels }) => pixels))).toBeGreaterThanOrEqual(20);
  });

  it('goes last into a closed group, and between two closed groups', () => {
    const places = toPlacesOnTheWay({ ...training, openGroupKeys: [], key: 'Warm up' }, 200);

    expect(places.map(({ place }) => place)).toEqual([
      'below nothing, in no group',
      'last, in Set',
      'below Set, in no group',
      'last, in Cool down',
      'below Cool down, in no group',
    ]);
    expect(Math.min(...places.map(({ pixels }) => pixels))).toBeGreaterThanOrEqual(20);
  });

  it('goes into an empty open group, and past it', () => {
    const steps = [toStep('Warm up', null)];
    const groups = [{ key: 'Set', name: 'Set', loopCount: 1, position: 1 }];
    const places = toPlacesOnTheWay({ steps, groups, openGroupKeys: ['Set'], key: 'Warm up' }, 200);

    expect(places.map(({ place }) => place)).toEqual([
      'below nothing, in no group',
      'below Set, in Set',
      'below Set:end, in no group',
    ]);
  });
});

describe('where a dragged group lands', () => {
  it('goes into another group, and never into the inner group of that group', () => {
    const places = toPlacesOnTheWay({ ...training, key: 'Cool down' }, -400);

    expect(places.map(({ place }) => place)).toEqual([
      'below Set:end, in no group',
      'below Set break, in Set',
      'below Round:end, in Set',
      'not allowed',
      'below Set, in Set',
      'below Warm up, in no group',
      'below nothing, in no group',
    ]);
  });

  it('goes past another group, and never into it, when it has a group inside', () => {
    const places = toPlacesOnTheWay({ ...training, key: 'Set' }, 300);

    expect(places.map(({ place }) => place)).toEqual([
      'below Warm up, in no group',
      'not allowed',
      'below Cool down:end, in no group',
    ]);
  });
});
