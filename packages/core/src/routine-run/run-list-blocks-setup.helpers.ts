import { assertEvent, assign, cancel, enqueueActions } from 'xstate';

import { listNextBlocks, toCalendarDay } from './calendar-following.helpers';
import { toDayOutlook } from './day-outlook.helpers';
import { isSameMemory, toMemoryAfterRuns } from './event-memory.helpers';
import type { RoutineRunApis, RoutineRunClock } from './routine-run.domain';
import type { RunListEvent } from './run-list.domain';
import { writeRun } from './routine-run-requests.helpers';
import { readNow } from './routine-run-steps.helpers';
import { createBackgroundListSetup } from './run-list-background-setup.helpers';
import {
  isBlockDue,
  listFollowedCalendars,
  listRunIdsToPause,
  toBlockMessages,
  toBlocksElsewhere,
  toCalendarOutlooks,
  toItemsToRead,
} from './run-list-blocks.helpers';
import { toSleepNow } from './sleep-following.helpers';

const BLOCK_LISTS_ID = 'blockLists';
const BLOCK_TIMER_ID = 'blockTimer';
const NEWEST_RUNS_ID = 'newestRuns';
const LONGEST_TIMER_MILLISECONDS = 2_147_483_647;

const unconfirmedEvents = new Set<RunListEvent['type']>(['itemsRead', 'calendarDue']);

export const toldRuns = ['expectNextBlock', 'tellRuns'] as const;

export const followedCalendar = ['followCalendar', 'recordBlocksElsewhere', ...toldRuns] as const;

export const endedBlocks = ['rememberEndedBlocks'] as const;

export function createBlockListSetup(apis: RoutineRunApis, clock: RoutineRunClock) {
  return createBackgroundListSetup(apis, clock).extend({
    actions: {
      recordOpening: assign(() => ({ openedAt: readNow(clock) })),
      readItems: enqueueActions(({ context, event, enqueue }) => {
        const itemsToRead = toItemsToRead({ context, event });
        const input = { itemsToRead, lists: context.blockLists };
        enqueue.stopChild(BLOCK_LISTS_ID);
        enqueue.assign({ itemsToRead });
        enqueue.spawnChild('readBlockLists', { id: BLOCK_LISTS_ID, input });
      }),
      stopItemsRead: enqueueActions(({ enqueue }) => {
        enqueue.stopChild(BLOCK_LISTS_ID);
        enqueue.stopChild(NEWEST_RUNS_ID);
      }),
      recordItems: assign(({ event }) => {
        assertEvent(event, 'itemsRead');
        return { blockLists: event.lists, itemsToRead: [] };
      }),
      followCalendar: enqueueActions(({ context, event, enqueue }) => {
        const { deviceTimeZone, runs } = context;
        const now = readNow(clock);
        const [followed] = listFollowedCalendars(context, now, apis.ids);

        if (followed === undefined) {
          return;
        }

        if (isBlockDue(followed) && unconfirmedEvents.has(event.type)) {
          enqueue.stopChild(NEWEST_RUNS_ID);
          enqueue.spawnChild('readNewestRuns', { id: NEWEST_RUNS_ID });
          return;
        }

        followed.endings.forEach(({ runId, endedAt }) => {
          const ended = runs.filter(({ actor }) => actor.id === runId);
          ended.forEach(({ actor }) => enqueue.sendTo(actor, { type: 'blockEnded', endedAt }));
        });
        followed.startedRuns.forEach(savedRun =>
          enqueue.assign(({ context: current, spawn }) => {
            const { runId: id, source } = savedRun;
            const input = { deviceTimeZone, runId: id, source, savedRun, isStartRecorded: false };
            const actor = spawn('routineRun', { id, input, syncSnapshot: true });
            const started = { actor, snapshot: actor.getSnapshot() };
            return { runs: [...current.runs, started], message: null };
          })
        );
        const blockMessages = toBlockMessages(context.blockMessages, followed);
        const runIdsToPause = listRunIdsToPause(context, followed, now);
        enqueue.assign({ eventMemory: followed.memory, blockMessages, runIdsToPause });
        followed.sleep.ends.forEach(end =>
          enqueue(() => writeRun(() => apis.runLogApi.recordRunEnd(end)))
        );
        followed.sleep.starts.forEach(start =>
          enqueue(() => writeRun(() => apis.runLogApi.recordRunStart(start)))
        );

        if (!isSameMemory(followed.memory, context.eventMemory)) {
          enqueue(() => writeRun(() => apis.runStore.saveEventMemory(followed.memory)));
        }
      }),
      confirmBlocks: enqueueActions(({ context, enqueue }) => {
        const now = readNow(clock);

        if (listFollowedCalendars(context, now, apis.ids).some(isBlockDue)) {
          enqueue.raise({ type: 'blocksConfirmed' });
        }
      }),
      rememberEndedBlocks: enqueueActions(({ context, enqueue }) => {
        const now = readNow(clock);
        const eventMemory = toMemoryAfterRuns(context.eventMemory, context.runs, now);

        if (eventMemory !== context.eventMemory) {
          enqueue.assign({ eventMemory });
          enqueue(() => writeRun(() => apis.runStore.saveEventMemory(eventMemory)));
        }
      }),
      recordBlocksElsewhere: assign(({ context }) => {
        const now = readNow(clock);
        return { blocksElsewhere: toBlocksElsewhere(context, now, apis.ids) };
      }),
      expectNextBlock: enqueueActions(({ context, enqueue }) => {
        const { blockLists: lists, deviceTimeZone, eventMemory, openedAt } = context;
        enqueue.cancel(BLOCK_TIMER_ID);

        if (lists === null) {
          return;
        }

        const now = readNow(clock);
        const moment = { lists, deviceTimeZone, now };
        const { timeline, schedule } = toCalendarDay(moment, eventMemory.blocks);
        const { nextChangeAt } = schedule;
        const [nextBlock = null] = listNextBlocks(schedule);
        enqueue.assign({
          nextBlock,
          dayOutlook: toDayOutlook(timeline, schedule),
          sleep: toSleepNow(schedule, context.sleep, { openedAt, now }),
        });

        if (nextChangeAt !== null) {
          const delay = Math.min(nextChangeAt - now, LONGEST_TIMER_MILLISECONDS);
          enqueue.raise({ type: 'calendarDue' }, { id: BLOCK_TIMER_ID, delay });
        }
      }),
      tellRuns: enqueueActions(({ context, enqueue }) => {
        toCalendarOutlooks(context).forEach(({ actor, ...outlook }) =>
          enqueue.sendTo(actor, { type: 'calendarFollowed', ...outlook })
        );
      }),
      stopBlockTimer: cancel(BLOCK_TIMER_ID),
    },
  });
}
