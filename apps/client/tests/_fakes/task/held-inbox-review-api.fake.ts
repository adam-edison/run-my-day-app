import type { ReviewTaskRequest, ReviewTaskResult } from '@run-my-day/core/inbox-review';

import { InboxReviewApiFake } from './inbox-review-api.fake';

export class HeldInboxReviewApiFake extends InboxReviewApiFake {
  private readonly heldReview = Promise.withResolvers<void>();

  releaseReview(): void {
    this.heldReview.resolve();
  }

  override async reviewTask(
    request: ReviewTaskRequest,
    signal: AbortSignal
  ): Promise<ReviewTaskResult> {
    await this.heldReview.promise;
    return super.reviewTask(request, signal);
  }
}
