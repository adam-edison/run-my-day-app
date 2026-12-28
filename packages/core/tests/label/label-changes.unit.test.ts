import { describe, expect, it } from 'vitest';

import { addLabel, deleteLabel, moveLabel, updateLabel } from '../../src/label/label';
import {
  gardenId,
  gardenWateringId,
  homeId,
  newId,
  toCategory,
  toChangedLabels,
  toPaths,
  toTag,
  workId,
  workPlanningId,
} from '../_fixtures/label/labels';

const tags = [
  toTag(workId, 'Work'),
  toTag(workPlanningId, 'Planning', { parentId: workId }),
  toTag(homeId, 'Home'),
  toTag(gardenId, 'Garden', { parentId: homeId }),
  toTag(gardenWateringId, 'Watering', { parentId: gardenId }),
];

describe('adding a tag', () => {
  it('adds "Planning" under Home while Work/Planning exists', () => {
    const planning = toTag(newId, 'Planning', { parentId: homeId });

    const result = addLabel(tags, planning, 'refuse');

    expect(toPaths(toChangedLabels(result))).toEqual([
      'Work',
      'Work › Planning',
      'Home',
      'Home › Garden',
      'Home › Garden › Watering',
      'Home › Planning',
    ]);
  });

  it('refuses " planning " under Work, because Work/Planning exists', () => {
    const planning = toTag(newId, ' planning ', { parentId: workId });

    const result = addLabel(tags, planning, 'refuse');

    expect(result).toEqual({ type: 'refused', refusal: 'nameTaken' });
  });

  it('refuses a tag under Home/Garden/Watering, because it would be on the fourth level', () => {
    const result = addLabel(tags, toTag(newId, 'Roses', { parentId: gardenWateringId }), 'refuse');

    expect(result).toEqual({ type: 'refused', refusal: 'tooDeep' });
  });

  it('refuses a second category "Home", and adds it while only a tag has that name', () => {
    const home = toCategory(newId, 'home');

    const withTag = addLabel(tags, home, 'refuse');
    const withCategory = addLabel([toCategory(homeId, 'Home')], home, 'refuse');

    expect(withTag.type).toBe('changed');
    expect(withCategory).toEqual({ type: 'refused', refusal: 'nameTaken' });
  });
});

describe('moving a tag', () => {
  it('refuses Home/Planning into Work, because Work/Planning exists', () => {
    const planning = toTag(newId, 'Planning', { parentId: homeId });
    const move = { id: newId, parentId: workId, afterId: null };

    const result = moveLabel([...tags, planning], move, 'refuse');

    expect(result).toEqual({ type: 'refused', refusal: 'nameTaken' });
  });

  it('refuses Home into Work, because Watering would be on the fourth level', () => {
    const result = moveLabel(tags, { id: homeId, parentId: workId, afterId: null }, 'refuse');

    expect(result).toEqual({ type: 'refused', refusal: 'tooDeep' });
  });

  it('refuses Home into Home/Garden, because Garden is inside Home', () => {
    const result = moveLabel(tags, { id: homeId, parentId: gardenId, afterId: null }, 'refuse');

    expect(result).toEqual({ type: 'refused', refusal: 'insideItself' });
  });

  it('moves Garden with its nested tag Watering to the first level, between Work and Home', () => {
    const move = { id: gardenId, parentId: null, afterId: workId };

    const result = moveLabel(tags, move, 'refuse');

    expect(toPaths(toChangedLabels(result))).toEqual([
      'Work',
      'Work › Planning',
      'Garden',
      'Garden › Watering',
      'Home',
    ]);
  });

  it('puts a tag first in its new place when it has no tag above it', () => {
    const move = { id: homeId, parentId: null, afterId: null };

    const result = moveLabel(tags, move, 'refuse');

    expect(toPaths(toChangedLabels(result))).toEqual([
      'Home',
      'Home › Garden',
      'Home › Garden › Watering',
      'Work',
      'Work › Planning',
    ]);
  });
});

describe('editing a tag', () => {
  it('renames Garden to "Yard", and keeps its color, its place, and its nested tag', () => {
    const result = updateLabel(tags, { id: gardenId, name: 'Yard' }, 'refuse');

    const labels = toChangedLabels(result);
    expect(labels.find(label => label.id === gardenId)?.color).toBe('blue');
    expect(toPaths(labels)).toEqual([
      'Work',
      'Work › Planning',
      'Home',
      'Home › Yard',
      'Home › Yard › Watering',
    ]);
  });

  it('keeps the new name from one device and the new color from another', () => {
    const renamed = updateLabel(tags, { id: gardenId, name: 'Yard' }, 'join');
    const recolored = updateLabel(
      toChangedLabels(renamed),
      { id: gardenId, color: 'teal' },
      'join'
    );

    const garden = toChangedLabels(recolored).find(label => label.id === gardenId);
    expect(garden).toMatchObject({ name: 'Yard', color: 'teal', parentId: homeId });
  });

  it('refuses to rename Home to "work"', () => {
    const result = updateLabel(tags, { id: homeId, name: 'work' }, 'refuse');

    expect(result).toEqual({ type: 'refused', refusal: 'nameTaken' });
  });

  it('refuses every change to a tag that was deleted', () => {
    const refused = { type: 'refused', refusal: 'notFound' };

    expect(updateLabel(tags, { id: newId, name: 'Town' }, 'refuse')).toEqual(refused);
    expect(moveLabel(tags, { id: newId, parentId: null, afterId: null }, 'refuse')).toEqual(
      refused
    );
    expect(deleteLabel(tags, { id: newId })).toEqual(refused);
  });
});
