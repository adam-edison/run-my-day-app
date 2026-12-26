import { describe, expect, it, vi } from 'vitest';
import { waitFor } from 'xstate';

import {
  type AddCommentResult,
  toTaskCommentListState,
} from '../../src/task-comment-list/task-comment-list';
import { startCommentList } from '../_fixtures/task-comment-list/started-comment-list';

describe('task comment list', () => {
  it('saves a new comment trimmed and on top when the user leaves the Notes page', async () => {
    const addComment = vi.fn().mockResolvedValue({
      type: 'added',
      comment: { id: 'bought', createdAt: '2026-12-04T15:00:00.000Z', text: 'Bought a new valve' },
    });
    const { actor } = await startCommentList(
      [{ id: 'worn', createdAt: '2026-12-03T15:00:00.000Z', text: 'The valve is worn' }],
      { addComment }
    );

    actor.send({ type: 'commentStarted', key: 'operation-1', text: '' });
    actor.send({
      type: 'textChanged',
      key: 'operation-1',
      text: '  Bought a new valve  ',
      timing: 'typed',
    });
    actor.send({ type: 'commentsClosed' });
    actor.send({ type: 'leaveRequested' });
    await waitFor(actor, snapshot => snapshot.context.comments.length === 2);

    expect(addComment).toHaveBeenCalledExactlyOnceWith(
      {
        taskId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        editEventId: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d',
        text: 'Bought a new valve',
        operationId: 'operation-1',
      },
      expect.any(AbortSignal)
    );
    const { rows } = toTaskCommentListState(actor.getSnapshot());
    expect(rows.map(row => row.text)).toEqual(['Bought a new valve', 'The valve is worn']);
  });

  it('drops a new comment that is left empty and sends nothing', async () => {
    const { actor, commentApi } = await startCommentList([]);

    actor.send({ type: 'commentStarted', key: 'operation-1', text: '' });
    expect(toTaskCommentListState(actor.getSnapshot()).rows).toHaveLength(1);
    actor.send({ type: 'textChanged', key: 'operation-1', text: '   ', timing: 'tapped' });
    actor.send({ type: 'commentLeft', key: 'operation-1' });

    expect(toTaskCommentListState(actor.getSnapshot()).rows).toEqual([]);
    expect(commentApi.addComment).not.toHaveBeenCalled();
  });

  it('gives an emptied saved comment its last text back when the user leaves it', async () => {
    const { actor, commentApi } = await startCommentList([
      { id: 'worn', createdAt: '2026-12-03T15:00:00.000Z', text: 'The valve is worn' },
    ]);

    actor.send({ type: 'textChanged', key: 'worn', text: '', timing: 'tapped' });
    expect(toTaskCommentListState(actor.getSnapshot()).rows[0]?.text).toBe('');
    actor.send({ type: 'commentLeft', key: 'worn' });

    expect(toTaskCommentListState(actor.getSnapshot()).rows[0]?.text).toBe('The valve is worn');
    expect(commentApi.editComment).not.toHaveBeenCalled();
  });

  it('saves a typed change when the user leaves the comment, and gives it back when the comment is emptied right after', async () => {
    const editComment = vi.fn().mockResolvedValue({
      type: 'edited',
      comment: { id: 'worn', createdAt: '2026-12-03T15:00:00.000Z', text: 'The valve is old' },
    });
    const { actor } = await startCommentList(
      [{ id: 'worn', createdAt: '2026-12-03T15:00:00.000Z', text: 'The valve is worn' }],
      { editComment }
    );

    actor.send({ type: 'textChanged', key: 'worn', text: 'The valve is old', timing: 'typed' });
    actor.send({ type: 'commentLeft', key: 'worn' });
    actor.send({ type: 'textChanged', key: 'worn', text: '', timing: 'typed' });
    actor.send({ type: 'commentLeft', key: 'worn' });
    await waitFor(actor, snapshot => snapshot.context.comments[0]?.text === 'The valve is old');

    expect(editComment).toHaveBeenCalledOnce();
    expect(toTaskCommentListState(actor.getSnapshot()).rows[0]?.text).toBe('The valve is old');
  });

  it('saves the changed text of a saved comment as an edit', async () => {
    const editComment = vi.fn().mockResolvedValue({
      type: 'edited',
      comment: { id: 'worn', createdAt: '2026-12-03T15:00:00.000Z', text: 'The valve is old' },
    });
    const { actor } = await startCommentList(
      [{ id: 'worn', createdAt: '2026-12-03T15:00:00.000Z', text: 'The valve is worn' }],
      { editComment }
    );

    actor.send({ type: 'textChanged', key: 'worn', text: 'The valve is old', timing: 'tapped' });
    await waitFor(actor, snapshot => snapshot.context.comments[0]?.text === 'The valve is old');

    expect(editComment.mock.calls[0]?.[0]).toMatchObject({ id: 'worn', text: 'The valve is old' });
    expect(toTaskCommentListState(actor.getSnapshot()).saveStatus).toBe('saved');
  });

  it('adds a comment once and sends the text typed during the add as an edit', async () => {
    let answerAdd: (result: AddCommentResult) => void = vi.fn();
    const addComment = vi.fn().mockReturnValue(
      new Promise<AddCommentResult>(resolve => {
        answerAdd = resolve;
      })
    );
    const editComment = vi.fn().mockResolvedValue({
      type: 'edited',
      comment: { id: 'bought', createdAt: '2026-12-04T15:00:00.000Z', text: 'Bought a valve' },
    });
    const { actor } = await startCommentList([], { addComment, editComment });

    actor.send({ type: 'commentStarted', key: 'operation-1', text: 'Bought' });
    actor.send({
      type: 'textChanged',
      key: 'operation-1',
      text: 'Bought a valve',
      timing: 'typed',
    });
    answerAdd({
      type: 'added',
      comment: { id: 'bought', createdAt: '2026-12-04T15:00:00.000Z', text: 'Bought' },
    });
    await waitFor(actor, snapshot => snapshot.context.comments[0]?.text === 'Bought a valve');

    expect(addComment).toHaveBeenCalledOnce();
    expect(editComment.mock.calls[0]?.[0]).toMatchObject({ id: 'bought', text: 'Bought a valve' });
  });

  it('keeps an unsaved comment and asks before leaving when the server does not answer', async () => {
    const addComment = vi.fn().mockRejectedValue(new Error('offline'));
    const { actor } = await startCommentList([], { addComment });

    actor.send({ type: 'commentStarted', key: 'operation-1', text: 'Bought a new valve' });
    await waitFor(actor, snapshot => snapshot.matches({ open: { autosave: 'retrying' } }));
    actor.send({ type: 'leaveRequested' });

    expect(toTaskCommentListState(actor.getSnapshot())).toMatchObject({
      saveStatus: 'retrying',
      isConfirmingLeave: true,
      rows: [{ key: 'operation-1', text: 'Bought a new valve' }],
    });
  });

  it('allows leaving after the user discards an unsaved comment', async () => {
    const addComment = vi.fn().mockResolvedValue({ type: 'rejected', rejection: 'taskLocked' });
    const { actor } = await startCommentList([], { addComment });
    const leave = vi.fn();
    actor.on('readyToLeave', leave);

    actor.send({ type: 'commentStarted', key: 'operation-1', text: 'Bought a new valve' });
    await waitFor(actor, snapshot => snapshot.matches({ open: { autosave: 'refused' } }));
    actor.send({ type: 'leaveRequested' });
    expect(leave).not.toHaveBeenCalled();
    actor.send({ type: 'changesDiscarded' });

    expect(leave).toHaveBeenCalledOnce();
    expect(toTaskCommentListState(actor.getSnapshot()).rows).toEqual([]);
  });

  it('keeps a comment on a canceled delete and removes it after a confirmed delete', async () => {
    const { actor, commentApi } = await startCommentList([
      { id: 'bought', createdAt: '2026-12-04T15:00:00.000Z', text: 'Bought a new valve' },
    ]);

    actor.send({ type: 'deleteRequested', commentId: 'bought' });
    actor.send({ type: 'deleteCanceled' });
    expect(actor.getSnapshot().context.comments).toHaveLength(1);

    actor.send({ type: 'deleteRequested', commentId: 'bought' });
    actor.send({ type: 'deleteConfirmed' });
    await waitFor(actor, snapshot => snapshot.context.comments.length === 0);

    expect(commentApi.deleteComment).toHaveBeenCalledOnce();
  });

  it('removes a comment that was already deleted elsewhere when its delete is confirmed', async () => {
    const deleteComment = vi.fn().mockResolvedValue({ type: 'rejected', rejection: 'notFound' });
    const { actor } = await startCommentList(
      [{ id: 'bought', createdAt: '2026-12-04T15:00:00.000Z', text: 'Bought a new valve' }],
      { deleteComment }
    );

    actor.send({ type: 'deleteRequested', commentId: 'bought' });
    actor.send({ type: 'deleteConfirmed' });
    await waitFor(actor, snapshot => snapshot.context.comments.length === 0);

    expect(toTaskCommentListState(actor.getSnapshot()).deleteProblem).toBeNull();
  });
});
