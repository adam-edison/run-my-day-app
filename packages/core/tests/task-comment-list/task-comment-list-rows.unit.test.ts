import { describe, expect, it, vi } from 'vitest';
import { waitFor } from 'xstate';

import {
  type EditCommentResult,
  toTaskCommentListState,
} from '../../src/task-comment-list/task-comment-list';
import { startCommentList } from '../_fixtures/task-comment-list/started-comment-list';

describe('the rows of the task comment list', () => {
  it('keeps the key of a new comment after it is saved and left, and edits the saved comment by that key', async () => {
    const addComment = vi.fn().mockResolvedValue({
      type: 'added',
      comment: { id: 'bought', createdAt: '2026-12-04T15:00:00.000Z', text: 'Bought a valve' },
    });
    const editComment = vi.fn().mockResolvedValue({
      type: 'edited',
      comment: { id: 'bought', createdAt: '2026-12-04T15:00:00.000Z', text: 'Bought two valves' },
    });
    const { actor } = await startCommentList([], { addComment, editComment });

    actor.send({ type: 'commentStarted', key: 'operation-1', text: 'Bought a valve' });
    actor.send({ type: 'commentLeft', key: 'operation-1' });
    await waitFor(actor, snapshot => snapshot.context.comments.length === 1);
    expect(toTaskCommentListState(actor.getSnapshot()).rows).toEqual([
      {
        key: 'operation-1',
        commentId: 'bought',
        createdAt: '2026-12-04T15:00:00.000Z',
        text: 'Bought a valve',
      },
    ]);

    actor.send({
      type: 'textChanged',
      key: 'operation-1',
      text: 'Bought two valves',
      timing: 'tapped',
    });
    await waitFor(actor, snapshot => snapshot.context.comments[0]?.text === 'Bought two valves');
    expect(editComment.mock.calls[0]?.[0]).toMatchObject({ id: 'bought' });
  });

  it('shows a restored new comment once when the server already has it', async () => {
    const comment = {
      id: 'bought',
      createdAt: '2026-12-04T15:00:00.000Z',
      text: 'Bought a valve',
    };
    const addComment = vi.fn().mockResolvedValue({ type: 'added', comment });
    const { actor } = await startCommentList([comment], { addComment });

    actor.send({
      type: 'draftsRestored',
      drafts: [{ key: 'operation-1', commentId: null, text: 'Bought a valve', isOpen: true }],
    });
    await waitFor(actor, snapshot => snapshot.context.drafts.length === 0);

    expect(addComment).toHaveBeenCalledOnce();
    expect(toTaskCommentListState(actor.getSnapshot()).rows.map(row => row.commentId)).toEqual([
      'bought',
    ]);
  });

  it('saves another comment while one is refused, and keeps the message of the refused one', async () => {
    const editComment = vi.fn(({ id, text }: { id: string; text: string }) =>
      Promise.resolve(
        id === 'worn'
          ? { type: 'rejected', rejection: 'notFound' }
          : { type: 'edited', comment: { id, createdAt: '2026-12-02T15:00:00.000Z', text } }
      )
    );
    const { actor } = await startCommentList(
      [
        { id: 'worn', createdAt: '2026-12-03T15:00:00.000Z', text: 'The valve is worn' },
        { id: 'called', createdAt: '2026-12-02T15:00:00.000Z', text: 'Called the plumber' },
      ],
      { editComment }
    );

    actor.send({ type: 'textChanged', key: 'worn', text: 'The valve is old', timing: 'tapped' });
    await waitFor(actor, snapshot => snapshot.matches({ open: { autosave: 'refused' } }));
    actor.send({ type: 'textChanged', key: 'called', text: 'Called twice', timing: 'tapped' });
    await waitFor(actor, snapshot => snapshot.context.comments[1]?.text === 'Called twice');

    const state = toTaskCommentListState(actor.getSnapshot());
    expect(editComment.mock.calls.map(([request]) => request.id)).toEqual(['worn', 'called']);
    expect(state.saveStatus).toBe('refused');
    expect(state.rejection).toBe('notFound');
    expect(state.rows.map(row => row.text)).toEqual(['The valve is old', 'Called twice']);
  });

  it('sends a refused comment again after its text changes', async () => {
    const editComment = vi
      .fn()
      .mockResolvedValueOnce({ type: 'rejected', rejection: 'invalidText' })
      .mockResolvedValue({
        type: 'edited',
        comment: { id: 'worn', createdAt: '2026-12-03T15:00:00.000Z', text: 'The valve is new' },
      });
    const { actor } = await startCommentList(
      [{ id: 'worn', createdAt: '2026-12-03T15:00:00.000Z', text: 'The valve is worn' }],
      { editComment }
    );

    actor.send({ type: 'textChanged', key: 'worn', text: 'The valve is old', timing: 'tapped' });
    await waitFor(actor, snapshot => snapshot.matches({ open: { autosave: 'refused' } }));
    actor.send({ type: 'textChanged', key: 'worn', text: 'The valve is new', timing: 'tapped' });
    await waitFor(actor, snapshot => snapshot.context.comments[0]?.text === 'The valve is new');

    const state = toTaskCommentListState(actor.getSnapshot());
    expect(state.saveStatus).toBe('saved');
    expect(state.rejection).toBeNull();
  });

  it('keeps and saves the unsaved text of a comment when its delete fails', async () => {
    const editComment = vi.fn().mockResolvedValue({
      type: 'edited',
      comment: { id: 'worn', createdAt: '2026-12-03T15:00:00.000Z', text: 'The valve is old' },
    });
    const deleteComment = vi.fn().mockRejectedValue(new Error('Offline'));
    const { actor } = await startCommentList(
      [{ id: 'worn', createdAt: '2026-12-03T15:00:00.000Z', text: 'The valve is worn' }],
      { editComment, deleteComment }
    );

    actor.send({ type: 'textChanged', key: 'worn', text: 'The valve is old', timing: 'typed' });
    actor.send({ type: 'deleteRequested', commentId: 'worn' });
    actor.send({ type: 'deleteConfirmed' });
    await waitFor(actor, snapshot => snapshot.context.deleteProblem !== null);
    expect(toTaskCommentListState(actor.getSnapshot()).rows[0]?.text).toBe('The valve is old');

    await waitFor(actor, snapshot => snapshot.context.comments[0]?.text === 'The valve is old');
    expect(editComment).toHaveBeenCalledOnce();
  });

  it('finishes the save of one comment when the delete of another one fails during it', async () => {
    let answerEdit: (result: EditCommentResult) => void = vi.fn();
    const editComment = vi.fn().mockReturnValue(
      new Promise<EditCommentResult>(resolve => {
        answerEdit = resolve;
      })
    );
    const deleteComment = vi.fn().mockRejectedValue(new Error('Offline'));
    const { actor } = await startCommentList(
      [
        { id: 'worn', createdAt: '2026-12-03T15:00:00.000Z', text: 'The valve is worn' },
        { id: 'called', createdAt: '2026-12-02T15:00:00.000Z', text: 'Called the plumber' },
      ],
      { editComment, deleteComment }
    );

    actor.send({ type: 'textChanged', key: 'worn', text: 'The valve is old', timing: 'tapped' });
    actor.send({ type: 'deleteRequested', commentId: 'called' });
    actor.send({ type: 'deleteConfirmed' });
    await waitFor(actor, snapshot => snapshot.context.deleteProblem !== null);
    answerEdit({
      type: 'edited',
      comment: { id: 'worn', createdAt: '2026-12-03T15:00:00.000Z', text: 'The valve is old' },
    });
    await waitFor(actor, snapshot => snapshot.context.comments[0]?.text === 'The valve is old');

    expect(editComment).toHaveBeenCalledOnce();
    expect(toTaskCommentListState(actor.getSnapshot()).saveStatus).toBe('saved');
  });
});
