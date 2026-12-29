import { assertEvent, assign, cancel, enqueueActions, stopChild } from 'xstate';

import {
  listNextBlocks,
  toCalendarSchedule,
  toFollowedCalendar,
} from './calendar-following.helpers';
import { toMemoryAfterRuns } from './event-memory.helpers';
import type { RoutineRunApis, RoutineRunClock } from './routine-run.domain';
import { writeRun } from './routine-run-requests.helpers';
import { readNow } from './routine-run-steps.helpers';
import { createBackgroundListSetup } from './run-list-background-setup.helpers';
import { listBusyTaskIds } from './run-list-background.helpers';
import { toCalendarOutlooks } from './run-list-blocks.helpers';
import { isGoing } from './run-list-state.helpers';

const BLOCK_LISTS_ID = 'blockLists';
const BLOCK_TIMER_ID = 'blockTimer';
const LONGEST_TIMER_MILLISECONDS = 2_147_483_647;

export const followedCalendar = [
  'followCalendar',
  'keepEvents',
  'expectNextBlock',
  'tellRuns',
] as const;

export const endedBlocks = ['rememberEndedBlocks'] as const;

export function createBlockListSetup(apis: RoutineRunApis, clock: RoutineRunClock) {
  return createBackgroundListSetup(apis, clock).extend({
    actions: {
      readItems: enqueueActions(({ enqueue }) => {
        enqueue.stopChild(BLOCK_LISTS_ID);
        enqueue.spawnChild('readBlockLists', { id: BLOCK_LISTS_ID });
      }),
      stopItemsRead: stopChild(BLOCK_LISTS_ID),
      recordItems: assign(({ event }) => {
        assertEvent(event, 'itemsRead');
        return { blockLists: event.lists };
      }),
      followCalendar: enqueueActions(({ context, enqueue }) => {
        const { blockLists: lists, deviceTimeZone, eventMemory: memory, runs } = context;

        if (lists === null) {
          return;
        }

        const now = readNow(clock);
        const moment = { lists, deviceTimeZone, busyTaskIds: listBusyTaskIds(context), now };
        const goingRunIds = runs.filter(isGoing).map(({ actor }) => actor.id);
        const followed = toFollowedCalendar(moment, { memory, goingRunIds }, apis.ids);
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
        const blockMessages = [...context.blockMessages, ...followed.messages];
        enqueue.assign({ eventMemory: followed.memory, blockMessages });
      }),
      keepEvents: ({ context }) => {
        writeRun(() => apis.runStore.saveEventMemory(context.eventMemory));
      },
      rememberEndedBlocks: enqueueActions(({ context, enqueue }) => {
        const now = readNow(clock);
        const eventMemory = toMemoryAfterRuns(context.eventMemory, context.runs, now);

        if (eventMemory !== context.eventMemory) {
          enqueue.assign({ eventMemory });
          enqueue(() => writeRun(() => apis.runStore.saveEventMemory(eventMemory)));
        }
      }),
      expectNextBlock: enqueueActions(({ context, enqueue }) => {
        const { blockLists: lists, deviceTimeZone, eventMemory } = context;
        enqueue.cancel(BLOCK_TIMER_ID);

        if (lists === null) {
          return;
        }

        const now = readNow(clock);
        const schedule = toCalendarSchedule({ lists, deviceTimeZone, now }, eventMemory.blocks);
        const { nextChangeAt } = schedule;
        const [nextBlock = null] = listNextBlocks(schedule);
        enqueue.assign({ nextBlock });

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
