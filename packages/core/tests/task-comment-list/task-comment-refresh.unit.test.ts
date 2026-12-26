import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { waitFor } from 'xstate';

import {
  type AddCommentResult,
  toTaskCommentListState,
} from '../../src/task-comment-list/task-comment-list';
import { startCommentList } from '../_fixtures/task-comment-list/started-comment-list';

const worn = { id: 'worn', createdAt: '2026-12-03T15:00:00.000Z', text: 'The valve is worn' };
const bought = { id: 'bought', createdAt: '2026-12-04T15:00:00.000Z', text: 'Bought a valve' };

describe('open comments after a change on another device', () => {
  it('shows a comment that another device added, and keeps the new comment that the user types', async () => {
    const { actor, commentApi } = await startCommentList([worn]);
    commentApi.listComments.mockResolvedValue({ type: 'loaded', comments: [bought, worn] });
    actor.send({ type: 'commentStarted', key: 'operation-1', text: '' });
    actor.send({ type: 'textChanged', key: 'operation-1', text: 'Call Sam', timing: 'typed' });

    actor.send({ type: 'changeNoticed' });
    await waitFor(actor, snapshot => snapshot.context.comments.length === 2);

    const { rows } = toTaskCommentListState(actor.getSnapshot());
    expect(rows.map(row => row.text)).toEqual(['Call Sam', 'Bought a valve', 'The valve is worn']);
  });

  it('keeps the typed text of a comment that another device changed too', async () => {
    const { actor, commentApi } = await startCommentList([worn]);
    const changed = { ...worn, text: 'The valve leaks' };
    commentApi.listComments.mockResolvedValue({ type: 'loaded', comments: [changed] });
    actor.send({ type: 'textChanged', key: 'worn', text: 'The valve is old', timing: 'typed' });

    actor.send({ type: 'changeNoticed' });
    await waitFor(actor, snapshot => snapshot.context.comments[0]?.text === 'The valve leaks');

    expect(toTaskCommentListState(actor.getSnapshot()).rows).toMatchObject([
      { text: 'The valve is old' },
    ]);
  });

  it('shows the new text in an open comment that the user has not changed', async () => {
    const { actor, commentApi } = await startCommentList([worn]);
    const changed = { ...worn, text: 'The valve leaks' };
    commentApi.listComments.mockResolvedValue({ type: 'loaded', comments: [changed] });
    actor.send({
      type: 'textChanged',
      key: 'worn',
      text: 'The valve is worn',
      timing: 'tapped',
    });

    actor.send({ type: 'changeNoticed' });
    await waitFor(actor, snapshot => snapshot.context.comments[0]?.text === 'The valve leaks');

    const state = toTaskCommentListState(actor.getSnapshot());
    expect(state.rows).toMatchObject([{ text: 'The valve leaks' }]);
    expect(state.unsavedDrafts).toEqual([]);
  });

  it('drops the typed change of a comment that another device deleted, and says that the comment is gone', async () => {
    const { actor, commentApi } = await startCommentList([worn]);
    commentApi.listComments.mockResolvedValue({ type: 'loaded', comments: [] });
    actor.send({ type: 'textChanged', key: 'worn', text: 'The valve is old', timing: 'typed' });

    actor.send({ type: 'changeNoticed' });
    await waitFor(actor, snapshot => snapshot.context.comments.length === 0);

    expect(toTaskCommentListState(actor.getSnapshot())).toMatchObject({
      rows: [],
      unsavedDrafts: [],
      deleteProblem: 'deletedElsewhere',
    });
    expect(commentApi.editComment).not.toHaveBeenCalled();
  });

  it('reads the comments only after a save in progress ends', async () => {
    let answerAdd: (result: AddCommentResult) => void = vi.fn();
    const addComment = vi.fn().mockReturnValue(
      new Promise<AddCommentResult>(resolve => {
        answerAdd = resolve;
      })
    );
    const { actor, commentApi } = await startCommentList([worn], { addComment });
    commentApi.listComments.mockResolvedValue({ type: 'loaded', comments: [bought] });
    actor.send({ type: 'commentStarted', key: 'operation-1', text: 'Bought a valve' });

    actor.send({ type: 'changeNoticed' });
    const readsDuringTheSave = commentApi.listComments.mock.calls.length;
    answerAdd({ type: 'added', comment: bought });
    await waitFor(actor, snapshot => snapshot.context.comments[0]?.id === 'bought');
    await waitFor(actor, snapshot => snapshot.context.comments.length === 1);

    expect(readsDuringTheSave).toBe(1);
    expect(commentApi.listComments).toHaveBeenCalledTimes(2);
    expect(toTaskCommentListState(actor.getSnapshot()).rows).toMatchObject([
      { text: 'Bought a valve' },
    ]);
  });

  it('keeps the comments when the server does not answer, and reads them again after 5 seconds', async () => {
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const { actor, commentApi } = await startCommentList([worn]);
    commentApi.listComments.mockRejectedValueOnce(new Error('offline'));
    commentApi.listComments.mockResolvedValueOnce({ type: 'loaded', comments: [bought, worn] });

    actor.send({ type: 'changeNoticed' });
    await vi.advanceTimersByTimeAsync(4000);
    const rowsBefore = toTaskCommentListState(actor.getSnapshot()).rows.map(row => row.text);
    await vi.advanceTimersByTimeAsync(1000);
    const rowsAfter = toTaskCommentListState(actor.getSnapshot()).rows.map(row => row.text);

    expect(rowsBefore).toEqual(['The valve is worn']);
    expect(rowsAfter).toEqual(['Bought a valve', 'The valve is worn']);
  });
});
