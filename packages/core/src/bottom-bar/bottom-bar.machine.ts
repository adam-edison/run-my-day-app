import { assertEvent, assign, setup } from 'xstate';

import {
  type BottomBarMachineTypes,
  type BottomBarPieceInput,
  bottomBarScrollDistance,
  initialBottomBarContents,
  pageEndDistance,
} from './bottom-bar.domain';

export function createBottomBarMachine() {
  return setup({
    types: {} as BottomBarMachineTypes,
    guards: {
      isAtPageEnd: isAtPageEnd,
      isScrolledDown: isScrolledDown,
      isScrolledUp: isScrolledUp,
    },
    actions: {
      recordOffset: assign(toOffsetContents),
      forgetOffset: assign(initialBottomBarContents),
    },
  }).createMachine({
    context: initialBottomBarContents,
    initial: 'shown',
    on: {
      pageOpened: { target: '.shown', actions: 'forgetOffset' },
    },
    states: {
      shown: {
        on: {
          pageScrolled: [
            { guard: 'isAtPageEnd', actions: 'recordOffset' },
            { guard: 'isScrolledDown', target: 'hidden', actions: 'recordOffset' },
            { guard: 'isScrolledUp', actions: 'recordOffset' },
          ],
        },
      },
      hidden: {
        on: {
          pageScrolled: [
            { guard: 'isAtPageEnd', target: 'shown', actions: 'recordOffset' },
            { guard: 'isScrolledUp', target: 'shown', actions: 'recordOffset' },
            { guard: 'isScrolledDown', actions: 'recordOffset' },
          ],
        },
      },
    },
  });
}

function isAtPageEnd({ event }: BottomBarPieceInput): boolean {
  assertEvent(event, 'pageScrolled');
  return event.distanceToEnd <= pageEndDistance;
}

function isScrolledDown({ context, event }: BottomBarPieceInput): boolean {
  assertEvent(event, 'pageScrolled');
  return event.offset > 0 && event.offset - context.lastOffset >= bottomBarScrollDistance;
}

function isScrolledUp({ context, event }: BottomBarPieceInput): boolean {
  assertEvent(event, 'pageScrolled');
  return event.offset <= 0 || context.lastOffset - event.offset >= bottomBarScrollDistance;
}

function toOffsetContents({ event }: BottomBarPieceInput) {
  assertEvent(event, 'pageScrolled');
  return { lastOffset: event.offset };
}
