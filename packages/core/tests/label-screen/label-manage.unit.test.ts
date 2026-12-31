import { describe, expect, it, vi } from 'vitest';
import { waitFor } from 'xstate';

import { gardenId, homeId, toTag } from '../_fixtures/label/labels';
import { createLabelChangeApi, startManage } from '../_fixtures/label-screen/label-manage';

describe('changes to the list of tags', () => {
  it('adds a tag with the typed name and the chosen color, closes the form, and gives the tag', async () => {
    const garden = toTag(gardenId, 'Garden', { color: 'green' });
    const api = createLabelChangeApi({ createLabel: { type: 'saved', label: garden } });
    const finishSave = vi.fn();
    const actor = startManage(api, { finishSave });

    actor.send({ type: 'draftOpened', draft: { id: null, kind: 'tag', name: '', color: 'teal' } });
    actor.send({ type: 'draftChanged', changes: { name: 'Garden' } });
    actor.send({ type: 'draftChanged', changes: { color: 'green' } });
    actor.send({ type: 'saveRequested', nextColor: null });
    await waitFor(actor, snapshot => snapshot.context.draft === null);

    expect(api.createLabel.mock.calls[0]?.[0]).toEqual({
      kind: 'tag',
      name: 'Garden',
      color: 'green',
      parentId: null,
    });
    expect(finishSave).toHaveBeenCalledWith(garden);
    actor.stop();
  });

  it('opens an empty form with the next color after a tag is added, and keeps the text typed during the save', async () => {
    const garden = toTag(gardenId, 'Garden', { color: 'teal' });
    const api = createLabelChangeApi({ createLabel: { type: 'saved', label: garden } });
    const finishSave = vi.fn();
    const actor = startManage(api, { finishSave });

    actor.send({
      type: 'draftOpened',
      draft: { id: null, kind: 'tag', name: 'Garden', color: 'teal' },
    });
    actor.send({ type: 'saveRequested', nextColor: 'green' });
    actor.send({ type: 'draftChanged', changes: { name: 'GardenHo' } });
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(actor.getSnapshot().context.draft).toEqual({
      id: null,
      kind: 'tag',
      name: 'Ho',
      color: 'green',
    });
    expect(finishSave).toHaveBeenCalledWith(garden);
    expect(api.createLabel.mock.calls.map(([request]) => request.name)).toEqual(['Garden']);
    actor.stop();
  });

  it('ignores letters typed while a new name of a tag is saved', async () => {
    const house = toTag(gardenId, 'House', { color: 'teal' });
    const api = createLabelChangeApi({ updateLabel: { type: 'saved', label: house } });
    const actor = startManage(api);

    actor.send({
      type: 'draftOpened',
      draft: { id: gardenId, kind: 'tag', name: 'House', color: 'teal' },
    });
    actor.send({ type: 'saveRequested', nextColor: null });
    actor.send({ type: 'draftChanged', changes: { name: 'Houses' } });

    expect(actor.getSnapshot().context.draft?.name).toBe('House');
    await waitFor(actor, snapshot => snapshot.value === 'ready');
    expect(actor.getSnapshot().context.draft).toBeNull();
    actor.stop();
  });

  it('keeps the form open with the problem when the name is taken, and drops the problem at the next letter', async () => {
    const api = createLabelChangeApi({ updateLabel: { type: 'rejected', rejection: 'nameTaken' } });
    const actor = startManage(api);

    actor.send({
      type: 'draftOpened',
      draft: { id: gardenId, kind: 'tag', name: 'Home', color: 'teal' },
    });
    actor.send({ type: 'saveRequested', nextColor: null });
    await waitFor(actor, snapshot => snapshot.context.draftProblem !== null);
    const refused = actor.getSnapshot().context;
    actor.send({ type: 'draftChanged', changes: { name: 'Homes' } });

    expect(refused.draftProblem).toBe('nameTaken');
    expect(refused.draft?.name).toBe('Home');
    expect(actor.getSnapshot().context.draftProblem).toBeNull();
    actor.stop();
  });

  it('gives the reason when a move is refused', async () => {
    const api = createLabelChangeApi({ moveLabel: { type: 'rejected', rejection: 'nameTaken' } });
    const finishRefusedMove = vi.fn();
    const actor = startManage(api, { finishRefusedMove });

    actor.send({
      type: 'moveRequested',
      kind: 'tag',
      request: { id: gardenId, parentId: homeId, afterId: null },
    });
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(finishRefusedMove).toHaveBeenCalledWith('nameTaken', 'tag');
    actor.stop();
  });

  it('deletes a tag only after the question is confirmed', async () => {
    const api = createLabelChangeApi({ deleteLabel: { type: 'deleted' } });
    const actor = startManage(api);
    const home = toTag(homeId, 'Home');

    actor.send({ type: 'deleteOpened', label: home });
    actor.send({ type: 'deleteClosed' });
    actor.send({ type: 'deleteConfirmed' });
    const canceledCalls = api.deleteLabel.mock.calls.length;
    actor.send({ type: 'deleteOpened', label: home });
    actor.send({ type: 'deleteConfirmed' });
    await waitFor(actor, snapshot => snapshot.context.deletedLabel === null);

    expect(canceledCalls).toBe(0);
    expect(api.deleteLabel.mock.calls.map(([request]) => request)).toEqual([{ id: homeId }]);
    actor.stop();
  });

  it('keeps the question open when the delete could not be saved', async () => {
    const api = createLabelChangeApi({});
    api.deleteLabel.mockRejectedValue(new Error('offline'));
    const actor = startManage(api);

    actor.send({ type: 'deleteOpened', label: toTag(homeId, 'Home') });
    actor.send({ type: 'deleteConfirmed' });
    await waitFor(actor, snapshot => snapshot.context.deleteProblem !== null);

    expect(actor.getSnapshot().context.deleteProblem).toBe('unconfirmed');
    expect(actor.getSnapshot().context.deletedLabel?.name).toBe('Home');
    actor.stop();
  });
});
