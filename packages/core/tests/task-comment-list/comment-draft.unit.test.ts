import { describe, expect, it } from 'vitest';

import { hasCommentDraft } from '../../src/task-comment-list/comment-list.helpers';

describe('comment draft', () => {
  it('counts typed new comment text as a draft', () => {
    const draft = {
      comments: [],
      newText: 'Called the plumber',
      editText: '',
      editingCommentId: null,
    };

    expect(hasCommentDraft(draft)).toBe(true);
  });

  it('does not count spaces in the new comment field as a draft', () => {
    const draft = { comments: [], newText: '   ', editText: '', editingCommentId: null };

    expect(hasCommentDraft(draft)).toBe(false);
  });

  it('counts an open edit with changed text as a draft', () => {
    const draft = {
      comments: [{ id: 'c1', createdAt: '2026-12-08T12:00:00.000Z', text: 'Plumber comes Friday' }],
      newText: '',
      editText: 'Plumber comes Monday',
      editingCommentId: 'c1',
    };

    expect(hasCommentDraft(draft)).toBe(true);
  });

  it('does not count an open edit with unchanged text as a draft', () => {
    const draft = {
      comments: [{ id: 'c1', createdAt: '2026-12-08T12:00:00.000Z', text: 'Plumber comes Friday' }],
      newText: '',
      editText: 'Plumber comes Friday',
      editingCommentId: 'c1',
    };

    expect(hasCommentDraft(draft)).toBe(false);
  });
});
