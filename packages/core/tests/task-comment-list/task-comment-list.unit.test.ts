import { describe, expect, it, vi } from 'vitest';
import { waitFor } from 'xstate';

import { startCommentList } from '../_fixtures/task-comment-list/started-comment-list';

describe('task comment list', () => {
  it('adds a trimmed comment on top and clears the typed text', async () => {
    const worn = {
      id: '11111111-1111-4111-8111-111111111111',
      createdAt: '2026-12-03T15:00:00.000Z',
      text: 'Plumber says the valve is worn',
    };
    const bought = {
      id: '22222222-2222-4222-8222-222222222222',
      createdAt: '2026-12-04T15:00:00.000Z',
      text: 'Bought a new valve',
    };
    const addComment = vi.fn().mockResolvedValue({ type: 'added', comment: bought });
    const { actor, clearNewText } = await startCommentList([worn], { addComment });

    actor.send({ type: 'submitted', text: '  Bought a new valve  ' });
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(addComment).toHaveBeenCalledWith(
      { taskId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', text: 'Bought a new valve' },
      expect.any(AbortSignal)
    );
    expect(actor.getSnapshot().context.comments).toEqual([bought, worn]);
    expect(clearNewText).toHaveBeenCalledOnce();
  });

  it('shows "Enter a comment." for spaces and sends nothing', async () => {
    const addComment = vi.fn();
    const { actor } = await startCommentList([], { addComment });

    actor.send({ type: 'submitted', text: '   ' });

    expect(actor.getSnapshot().context.textError).toBe('Enter a comment.');
    expect(addComment).not.toHaveBeenCalled();
  });

  it('keeps the typed text and records an unconfirmed add when the server does not answer', async () => {
    const addComment = vi.fn().mockRejectedValue(new Error('offline'));
    const { actor, clearNewText } = await startCommentList([], { addComment });

    actor.send({ type: 'submitted', text: 'Bought a new valve' });
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(actor.getSnapshot().context.unconfirmedChange).toBe('add');
    expect(clearNewText).not.toHaveBeenCalled();
  });

  it('opens an edit with the saved text, then replaces the comment and closes the edit', async () => {
    const worn = {
      id: '11111111-1111-4111-8111-111111111111',
      createdAt: '2026-12-03T15:00:00.000Z',
      text: 'Plumber says the valve is worn',
    };
    const old = { ...worn, text: 'Plumber says the valve is old' };
    const editComment = vi.fn().mockResolvedValue({ type: 'edited', comment: old });
    const { actor, setEditText } = await startCommentList([worn], { editComment });

    actor.send({ type: 'editRequested', commentId: worn.id });
    expect(setEditText).toHaveBeenCalledWith('Plumber says the valve is worn');
    actor.send({ type: 'editSubmitted', text: 'Plumber says the valve is old' });
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(actor.getSnapshot().context).toMatchObject({ comments: [old], editingCommentId: null });
  });

  it('keeps a comment on a canceled delete and removes it after a confirmed delete', async () => {
    const bought = {
      id: '22222222-2222-4222-8222-222222222222',
      createdAt: '2026-12-04T15:00:00.000Z',
      text: 'Bought a new valve',
    };
    const { actor, commentApi } = await startCommentList([bought]);

    actor.send({ type: 'deleteRequested', commentId: bought.id });
    actor.send({ type: 'deleteCanceled' });
    expect(actor.getSnapshot().context.comments).toEqual([bought]);

    actor.send({ type: 'deleteRequested', commentId: bought.id });
    actor.send({ type: 'deleteConfirmed' });
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(commentApi.deleteComment).toHaveBeenCalledOnce();
    expect(actor.getSnapshot().context.comments).toEqual([]);
  });

  it('removes a comment that was already deleted elsewhere when its delete is confirmed', async () => {
    const bought = {
      id: '22222222-2222-4222-8222-222222222222',
      createdAt: '2026-12-04T15:00:00.000Z',
      text: 'Bought a new valve',
    };
    const deleteComment = vi.fn().mockResolvedValue({ type: 'rejected', rejection: 'notFound' });
    const { actor } = await startCommentList([bought], { deleteComment });

    actor.send({ type: 'deleteRequested', commentId: bought.id });
    actor.send({ type: 'deleteConfirmed' });
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(actor.getSnapshot().context).toMatchObject({ comments: [], rejection: null });
  });
});
