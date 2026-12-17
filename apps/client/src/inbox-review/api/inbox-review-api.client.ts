import type {
  InboxReviewApiInterface,
  InboxReviewRejection,
  ReviewTaskRequest,
  ReviewTaskResult,
} from '@run-my-day/core/inbox-review';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
import type { InboxReviewApiClientInput } from '../inbox-review.domain';

const REJECTION_BY_CODE: Partial<Record<string, InboxReviewRejection>> = {
  NOT_FOUND: 'notFound',
  PRECONDITION_FAILED: 'duplicateTargetGone',
  CONFLICT: 'duplicateTargetClosed',
  UNAUTHORIZED: 'unauthorized',
};

export class InboxReviewApiClient implements InboxReviewApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: InboxReviewApiClientInput) {
    this.serverConnection = serverConnection;
  }

  async reviewTask(request: ReviewTaskRequest, signal: AbortSignal): Promise<ReviewTaskResult> {
    try {
      const task = await this.serverConnection.rpc.tasks.review(request, { signal });
      return { type: 'reviewed', task };
    } catch (error) {
      return toRejection(error, REJECTION_BY_CODE);
    }
  }
}
