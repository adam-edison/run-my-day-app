import { assertEvent, assign, fromCallback, setup } from 'xstate';

import {
  type InboxReviewApiInterface,
  type InboxReviewEffects,
  type InboxReviewEvent,
  type InboxReviewMachineTypes,
  type InboxReviewPieceInput,
  type InboxReviewRejection,
  initialInboxReviewContext,
  type ReviewTaskRequest,
  type ReviewTaskResult,
} from './inbox-review.domain';

export function createInboxReviewMachine(
  inboxReviewApi: InboxReviewApiInterface,
  effects: InboxReviewEffects
) {
  return setup({
    types: {} as InboxReviewMachineTypes,
    actors: { reviewTask: createReviewRequest(inboxReviewApi) },
    actions: {
      recordRequest: assign(toRequestContents),
      clearProblem: assign({ problem: null }),
      recordRejection: assign(toRejectionContents),
      recordUnconfirmed: assign({ problem: 'unconfirmed' as const }),
      recordPastSnooze: assign({ problem: 'pastSnoozeTime' as const }),
      reportReviewed: ({ event }) => {
        assertEvent(event, 'reviewSaved');
        effects.taskReviewed(event.task);
      },
      reportGone: ({ context, event }) => {
        assertEvent(event, 'reviewRejected');
        const goneIds = toGoneTaskIds(context.request, event.rejection);
        for (const goneId of goneIds) {
          effects.taskGone(goneId);
        }

        if (event.rejection === 'duplicateTargetClosed') {
          effects.tasksChanged();
        }
      },
    },
  }).createMachine({
    context: initialInboxReviewContext,
    initial: 'ready',
    states: {
      ready: {
        on: {
          reviewRequested: { target: 'reviewing', actions: 'recordRequest' },
          problemDismissed: { actions: 'clearProblem' },
          pastSnoozeChosen: { actions: 'recordPastSnooze' },
        },
      },
      reviewing: {
        invoke: { src: 'reviewTask', input: readRequest },
        on: {
          reviewSaved: { target: 'ready', actions: 'reportReviewed' },
          reviewRejected: { target: 'ready', actions: ['recordRejection', 'reportGone'] },
          reviewUnconfirmed: { target: 'ready', actions: 'recordUnconfirmed' },
        },
      },
    },
  });
}

function toGoneTaskIds(
  request: ReviewTaskRequest | null,
  rejection: InboxReviewRejection
): string[] {
  if (request === null) {
    return [];
  }

  if (rejection === 'notFound') {
    return [request.id];
  }

  const { review } = request;
  const isTargetGone = rejection === 'duplicateTargetGone' && review.action === 'markDuplicate';
  return isTargetGone ? [review.duplicateOfTaskId] : [];
}

function toRequestContents({ event }: InboxReviewPieceInput) {
  assertEvent(event, 'reviewRequested');
  return { request: event.request, problem: null };
}

function toRejectionContents({ event }: InboxReviewPieceInput) {
  assertEvent(event, 'reviewRejected');
  return { problem: event.rejection };
}

function readRequest({ context }: InboxReviewPieceInput): ReviewTaskRequest {
  if (context.request === null) {
    throw new Error('The inbox review started without a request');
  }

  return context.request;
}

function createReviewRequest(inboxReviewApi: InboxReviewApiInterface) {
  return fromCallback<InboxReviewEvent, ReviewTaskRequest>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptReview(inboxReviewApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptReview(
  inboxReviewApi: InboxReviewApiInterface,
  request: ReviewTaskRequest,
  signal: AbortSignal
): Promise<InboxReviewEvent> {
  try {
    const result = await inboxReviewApi.reviewTask(request, signal);
    return toResultEvent(result);
  } catch {
    return { type: 'reviewUnconfirmed' };
  }
}

function toResultEvent(result: ReviewTaskResult): InboxReviewEvent {
  if (result.type === 'reviewed') {
    return { type: 'reviewSaved', task: result.task };
  }

  return { type: 'reviewRejected', rejection: result.rejection };
}
