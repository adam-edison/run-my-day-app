import {
  createInboxReviewMachine,
  type InboxReview,
  isSnoozeTimeAhead,
  toInboxTasks,
  toSnoozeChoices,
  toSnoozeUntil,
} from '@run-my-day/core/inbox-review';
import { useMachine } from '@xstate/react';
import { useRef, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { InboxReviewInput } from '../inbox-review.domain';
import { INBOX_REVIEW_PROBLEMS } from '../inbox-review.messages';

export function useInboxReview({
  allItems,
  dayAndTimeHistory,
  onReviewed,
  onGone,
  onChanged,
}: InboxReviewInput) {
  const { inboxReviewApi, clock, deviceTimeZone } = useAppClients();
  const [isInboxChosen, setIsInboxChosen] = useState(false);
  const effects = useRef({ onReviewed, onGone, onChanged });
  effects.current = { onReviewed, onGone, onChanged };
  const [machine] = useState(() =>
    createInboxReviewMachine(inboxReviewApi, {
      taskReviewed: task => effects.current.onReviewed(task),
      taskGone: id => effects.current.onGone(id),
      tasksChanged: () => effects.current.onChanged(),
    })
  );
  const [snapshot, send] = useMachine(machine);
  const now = clock.now().toISOString();
  const moment = { dayAndTimeHistory, deviceTimeZone: deviceTimeZone.readTimeZone(), now };
  const { problem, request } = snapshot.context;
  const isReviewing = snapshot.matches('reviewing');

  return {
    isInboxChosen,
    inboxTasks: toInboxTasks(allItems, now),
    reviewingId: isReviewing ? (request?.id ?? null) : null,
    problem: problem === null ? null : INBOX_REVIEW_PROBLEMS[problem],
    isRefreshShown: problem === 'unconfirmed',
    snoozeChoices: toSnoozeChoices(moment),
    review(id: string, review: InboxReview): void {
      send({ type: 'reviewRequested', request: { id, review } });
    },
    snoozeAt(id: string, date: string, time: string | null): void {
      const until = toSnoozeUntil({ date, time }, moment);

      if (!isSnoozeTimeAhead(until, now)) {
        send({ type: 'pastSnoozeChosen' });
        return;
      }

      const snooze = { action: 'snooze' as const, snoozedUntil: until };
      send({ type: 'reviewRequested', request: { id, review: snooze } });
    },
    refresh(): void {
      send({ type: 'problemDismissed' });
      effects.current.onChanged();
    },
    chooseInbox(): void {
      setIsInboxChosen(true);
    },
    leaveInbox(): void {
      setIsInboxChosen(false);
      send({ type: 'problemDismissed' });
    },
  };
}
