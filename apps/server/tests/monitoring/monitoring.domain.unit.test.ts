import type { ErrorEvent } from '@sentry/node';
import { describe, expect, it } from 'vitest';

import { removeErrorEventDetails } from '../../src/monitoring/monitoring.domain';
import { TaskSaveError } from '../_fixtures/monitoring/task-save-error';

describe('removeErrorEventDetails', () => {
  describe('when an error report has request details', () => {
    it('keeps only the error class and code', () => {
      const event: ErrorEvent = {
        type: undefined,
        message: 'Could not save "Stretch hips"',
        request: { url: 'https://example.com/rpc/tasks', cookies: { session: 'secret' } },
        user: { id: 'user-1', email: 'ada@example.com' },
        exception: {
          values: [{ type: 'TaskSaveError', value: 'Could not save "Stretch hips"' }],
        },
      };
      const originalException = new TaskSaveError('Could not save "Stretch hips"');
      const cleanedEvent = removeErrorEventDetails(event, { originalException });

      expect(cleanedEvent).toEqual({
        type: undefined,
        exception: { values: [{ type: 'TaskSaveError', value: 'TaskSaveError ETASKSAVE' }] },
      });
    });
  });
});
