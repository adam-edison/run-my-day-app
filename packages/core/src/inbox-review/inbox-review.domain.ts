import { z } from 'zod';

import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import { type Task, taskIdRequestSchema, type TaskStatus } from '../task/task.domain';

export const inboxReviewSchema = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('accept') }),
  z.strictObject({ action: z.literal('decline') }),
  z.strictObject({ action: z.literal('markDuplicate'), duplicateOfTaskId: z.uuid() }),
  z.strictObject({ action: z.literal('snooze'), snoozedUntil: z.iso.datetime() }),
]);

export const sameTaskDuplicateMessage = 'A task cannot be a duplicate of itself.';

export const reviewTaskRequestSchema = taskIdRequestSchema
  .extend({ review: inboxReviewSchema })
  .refine(
    ({ id, review }) => review.action !== 'markDuplicate' || review.duplicateOfTaskId !== id,
    { error: sameTaskDuplicateMessage, path: ['review', 'duplicateOfTaskId'] }
  );

export type InboxReview = z.infer<typeof inboxReviewSchema>;

export type ReviewTaskRequest = z.infer<typeof reviewTaskRequestSchema>;

export interface InboxReviewChange {
  status: TaskStatus;
  snoozedUntil: string | null;
  duplicateOfTaskId: string | null;
}

export interface ClearedReview {
  snoozedUntil: null | undefined;
  duplicateOfTaskId: null | undefined;
}

export type InboxReviewOutcome =
  { type: 'reviewed'; change: InboxReviewChange } | { type: 'notInInbox' };

export type InboxReviewRejection = 'notFound' | 'duplicateTargetGone' | 'unauthorized';

export type ReviewTaskResult =
  { type: 'reviewed'; task: Task } | { type: 'rejected'; rejection: InboxReviewRejection };

export interface InboxReviewApiInterface {
  reviewTask(request: ReviewTaskRequest, signal: AbortSignal): Promise<ReviewTaskResult>;
}

export interface InboxReviewEffects {
  taskReviewed(task: Task): void;
  taskGone(id: string): void;
}

export type InboxReviewProblem = InboxReviewRejection | 'unconfirmed' | 'pastSnoozeTime';

export interface InboxReviewContext {
  request: ReviewTaskRequest | null;
  problem: InboxReviewProblem | null;
}

export type InboxReviewEvent =
  | { type: 'reviewRequested'; request: ReviewTaskRequest }
  | { type: 'problemDismissed' }
  | { type: 'pastSnoozeChosen' }
  | { type: 'reviewSaved'; task: Task }
  | { type: 'reviewRejected'; rejection: InboxReviewRejection }
  | { type: 'reviewUnconfirmed' };

export interface InboxReviewMachineTypes {
  context: InboxReviewContext;
  events: InboxReviewEvent;
}

export interface InboxReviewPieceInput {
  context: InboxReviewContext;
  event: InboxReviewEvent;
}

export const initialInboxReviewContext: InboxReviewContext = { request: null, problem: null };

export type SnoozeChoiceName = 'laterToday' | 'tomorrow' | 'nextWeek';

export interface SnoozeChoice {
  name: SnoozeChoiceName;
  until: string;
  date: string;
  time: string;
}

export interface SnoozeMomentInput {
  dayAndTimeHistory: DayAndTimeVersion[];
  deviceTimeZone: string;
  now: string;
}

export const snoozeMorningTime = '09:00';

export const laterTodayHours = 3;
