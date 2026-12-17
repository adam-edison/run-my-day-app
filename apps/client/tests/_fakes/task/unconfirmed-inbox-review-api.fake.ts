import type { ReviewTaskRequest, ReviewTaskResult } from '@run-my-day/core/inbox-review';

import { InboxReviewApiFake } from './inbox-review-api.fake';

export class UnconfirmedInboxReviewApiFake extends InboxReviewApiFake {
  override async reviewTask(request: ReviewTaskRequest): Promise<ReviewTaskResult> {
    this.requests.push(request);
    throw new Error('The connection dropped before the server answered');
  }
}
