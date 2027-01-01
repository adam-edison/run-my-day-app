import {
  type AreaName,
  type PageArea,
  toAreaMove,
  toAreaStack,
  withKnownPages,
} from '@run-my-day/core/area-pages';

import { moveInArea, openPages, readPageStack, reopenPages } from './page-stack';
import type { AreaSwitchInput } from './page-stack.domain';

export function showArea(
  input: AreaSwitchInput,
  area: AreaName,
  closedKeys: readonly string[] = []
): void {
  const { container, latestMemory, findLeaveGuards } = input;
  const stack = readPageStack(container);
  const memory = withKnownPages(latestMemory.current, stack.routeNames);
  const move = toAreaMove({ stack, memory, area, closedKeys });

  if (move.type !== 'showPages') {
    moveInArea(container, move);
    return;
  }

  const { routes } = toAreaStack(stack, memory);
  const blockingPages = routes.filter(({ key = '' }) => !closedKeys.includes(key));
  const [guard] = findLeaveGuards(blockingPages);

  if (guard !== undefined) {
    guard.ask({
      onLeave: () => showArea(input, area, [...closedKeys, guard.pageKey]),
      onStay: () => closedKeys.length > 0 && reopenPages(container, closedKeys),
    });
    return;
  }

  openPages(container, move.pages);
}

export function askAboutHiddenPage(
  input: AreaSwitchInput,
  areaBefore: PageArea,
  closedKeys: readonly string[] = []
): void {
  const { container, latestMemory, findLeaveGuards } = input;
  const stack = readPageStack(container);
  const shownKeys = toAreaStack(stack, latestMemory.current).routes.map(({ key }) => key);
  const settledKeys = [...shownKeys, ...closedKeys];
  const hiddenPages = stack.routes.filter(({ key }) => !settledKeys.includes(key));
  const [guard] = findLeaveGuards(hiddenPages);
  guard?.ask({
    onLeave: () => {
      reopenPages(container, [guard.pageKey]);
      askAboutHiddenPage(input, areaBefore, [...closedKeys, guard.pageKey]);
    },
    onStay: () => areaBefore !== 'none' && showArea(input, areaBefore),
  });
}
