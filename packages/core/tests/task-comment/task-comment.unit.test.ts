import { describe, expect, it } from 'vitest';

import { toCommentDateText } from '../../src/task-comment/comment-date.helpers';
import {
  addTaskCommentRequestSchema,
  commentTextSchema,
} from '../../src/task-comment/task-comment.domain';

describe('task comment definition', () => {
  it('trims spaces around a comment', () => {
    expect(commentTextSchema.parse('  Called the plumber\n')).toBe('Called the plumber');
  });

  it('refuses a comment made of spaces with a field message', () => {
    const result = commentTextSchema.safeParse('    ');

    expect(result.error?.issues.map(issue => issue.message)).toEqual(['Enter a comment.']);
  });

  it('refuses a comment containing a null character', () => {
    const result = commentTextSchema.safeParse('Called\0the plumber');

    expect(result.error?.issues.map(issue => issue.message)).toEqual([
      'Remove the unsupported character from the comment.',
    ]);
  });

  it('refuses an ID in an add request', () => {
    const result = addTaskCommentRequestSchema.safeParse({
      taskId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      text: 'Called the plumber',
    });

    expect(result.success).toBe(false);
  });
});

describe('comment date', () => {
  it('shows the date in the given time zone', () => {
    expect(toCommentDateText('2026-12-11T02:30:00.000Z', 'America/New_York')).toBe('Dec 10, 2026');
  });

  it('shows the next date when the time zone is already past midnight', () => {
    expect(toCommentDateText('2026-12-10T23:30:00.000Z', 'Asia/Tokyo')).toBe('Dec 11, 2026');
  });
});
