import { afterEach, describe, expect, it, vi } from 'vitest';

import { toBlockEditorState } from '../../src/block-editor/block-editor';
import { startBlockEditor } from '../_fixtures/block/open-block-editor';
import { toTestBlock } from '../_fixtures/block/test-block';

const routineId = '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d';
const shortTasksId = 'c1b2c3d4-0000-4000-8000-000000000001';
const routineEntry = { id: 'a1b2c3d4-0000-4000-8000-000000000001', routineId };
const viewEntry = {
  id: 'a1b2c3d4-0000-4000-8000-000000000002',
  taskViewId: shortTasksId,
  limit: { unit: 'tasks' as const, count: 3 },
};

afterEach(() => {
  vi.useRealTimers();
});

describe('the open block editor', () => {
  it('saves a routine and the same view twice, in the order in which they were added', async () => {
    const { actor, readSaved } = await startBlockEditor(toTestBlock('Morning'));
    const content = { taskViewId: shortTasksId, limit: null };

    actor.send({ type: 'entryAdded', key: routineEntry.id, content: { routineId } });
    actor.send({ type: 'entryAdded', key: viewEntry.id, content });
    actor.send({ type: 'entryAdded', key: 'a1b2c3d4-0000-4000-8000-000000000003', content });

    await vi.waitFor(() =>
      expect(readSaved().entries).toEqual([
        routineEntry,
        { id: viewEntry.id, taskViewId: shortTasksId, limit: null },
        { id: 'a1b2c3d4-0000-4000-8000-000000000003', taskViewId: shortTasksId, limit: null },
      ])
    );
  });

  it('sends only the limit when the limit of a view changes', async () => {
    const block = toTestBlock('Morning', { entries: [routineEntry, viewEntry] });
    const { actor, blockApi, readSaved } = await startBlockEditor(block);

    actor.send({ type: 'limitChanged', key: viewEntry.id, limit: { unit: 'minutes', count: 10 } });

    await vi.waitFor(() =>
      expect(readSaved().entries[1]).toMatchObject({ limit: { unit: 'minutes', count: 10 } })
    );
    expect(blockApi.saveBlock.mock.calls.map(([request]) => request)).toEqual([
      {
        id: block.id,
        entryChanges: {
          added: [],
          deletedIds: [],
          changed: [{ id: viewEntry.id, limit: { unit: 'minutes', count: 10 } }],
        },
      },
    ]);
  });

  it('saves a buffer of 10 minutes and the repeat', async () => {
    const { actor, readSaved } = await startBlockEditor(toTestBlock('Morning'));

    actor.send({ type: 'settingsChanged', settings: { bufferMinutes: 10 } });
    actor.send({ type: 'settingsChanged', settings: { isRepeating: true } });

    await vi.waitFor(() =>
      expect(readSaved()).toMatchObject({ bufferMinutes: 10, isRepeating: true })
    );
  });

  it('undoes and redoes a move', async () => {
    const block = toTestBlock('Morning', { entries: [routineEntry, viewEntry] });
    const { actor, readSaved } = await startBlockEditor(block);

    actor.send({ type: 'entryMoved', key: viewEntry.id, toIndex: 0 });
    await vi.waitFor(() => expect(readSaved().entries).toEqual([viewEntry, routineEntry]));
    actor.send({ type: 'undoRequested' });
    await vi.waitFor(() => expect(readSaved().entries).toEqual([routineEntry, viewEntry]));
    actor.send({ type: 'redoRequested' });

    await vi.waitFor(() => expect(readSaved().entries).toEqual([viewEntry, routineEntry]));
    expect(toBlockEditorState(actor.getSnapshot())).toMatchObject({
      canUndo: true,
      canRedo: false,
    });
  });

  it('puts a removed view back in its place with its limit when the removal is undone', async () => {
    const block = toTestBlock('Morning', { entries: [viewEntry, routineEntry] });
    const { actor, readSaved } = await startBlockEditor(block);

    actor.send({ type: 'entryRemoved', key: viewEntry.id });
    await vi.waitFor(() => expect(readSaved().entries).toEqual([routineEntry]));
    actor.send({ type: 'undoRequested' });

    await vi.waitFor(() => expect(readSaved().entries).toEqual([viewEntry, routineEntry]));
  });

  it('undoes a limit without undoing a buffer from another device', async () => {
    const block = toTestBlock('Morning', { entries: [viewEntry] });
    const { actor, readSaved, changeElsewhere } = await startBlockEditor(block);

    actor.send({ type: 'limitChanged', key: viewEntry.id, limit: null });
    await vi.waitFor(() => expect(readSaved().entries).toEqual([{ ...viewEntry, limit: null }]));
    changeElsewhere({ bufferMinutes: 15 });
    actor.send({ type: 'refreshed' });
    await vi.waitFor(() => expect(toBlockEditorState(actor.getSnapshot()).bufferMinutes).toBe(15));
    actor.send({ type: 'undoRequested' });

    await vi.waitFor(() =>
      expect(readSaved()).toMatchObject({ bufferMinutes: 15, entries: [viewEntry] })
    );
  });

  it('shows a message for an empty name, and sends nothing', async () => {
    const { actor, blockApi } = await startBlockEditor(toTestBlock('Morning'));

    actor.send({ type: 'nameChanged', name: '  ' });

    expect(toBlockEditorState(actor.getSnapshot())).toMatchObject({
      saveStatus: 'invalid',
      nameError: 'Enter a name.',
    });
    expect(blockApi.saveBlock).not.toHaveBeenCalled();
  });

  it('names the block that has the name already, and keeps the typed name', async () => {
    const { actor, readSaved } = await startBlockEditor(toTestBlock('Evening'), [
      toTestBlock('Morning'),
    ]);
    vi.useFakeTimers();

    actor.send({ type: 'nameChanged', name: 'morning' });
    await vi.advanceTimersByTimeAsync(1000);

    expect(toBlockEditorState(actor.getSnapshot())).toMatchObject({
      name: 'morning',
      saveStatus: 'refused',
      problem: { rejection: 'nameTaken', takenName: 'Morning' },
    });
    expect(readSaved().name).toBe('Evening');
  });

  it('archives the block only after you confirm it, and then finishes', async () => {
    const { actor, blockApi } = await startBlockEditor(toTestBlock('Morning'));

    actor.send({ type: 'archiveRequested' });
    const phaseBefore = toBlockEditorState(actor.getSnapshot()).phase;
    const callsBefore = blockApi.archiveBlock.mock.calls.length;
    actor.send({ type: 'archiveConfirmed' });

    await vi.waitFor(() =>
      expect(toBlockEditorState(actor.getSnapshot())).toMatchObject({
        phase: 'done',
        finishedChange: 'archive',
      })
    );
    expect(phaseBefore).toBe('confirmingArchive');
    expect(callsBefore).toBe(0);
  });

  it('changes nothing in an archived block', async () => {
    const block = toTestBlock('Morning', { isArchived: true, entries: [viewEntry] });
    const { actor, blockApi } = await startBlockEditor(block);

    actor.send({ type: 'entryRemoved', key: viewEntry.id });
    actor.send({ type: 'settingsChanged', settings: { bufferMinutes: 10 } });

    expect(toBlockEditorState(actor.getSnapshot())).toMatchObject({
      bufferMinutes: 0,
      entries: [{ key: viewEntry.id }],
    });
    expect(blockApi.saveBlock).not.toHaveBeenCalled();
  });

  it('stays archived when another block took its name', async () => {
    const block = toTestBlock('Morning', { isArchived: true });
    const { actor, readSaved } = await startBlockEditor(block, [toTestBlock('morning')]);

    actor.send({ type: 'restoreRequested' });

    await vi.waitFor(() =>
      expect(toBlockEditorState(actor.getSnapshot())).toMatchObject({
        phase: 'ready',
        isArchived: true,
        problem: { rejection: 'nameTaken', takenName: 'morning' },
      })
    );
    expect(readSaved().isArchived).toBe(true);
  });
});
