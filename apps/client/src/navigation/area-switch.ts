import { type AreaName, type PageArea, toAreaMove, toAreaStack } from '@run-my-day/core/area-pages';

import { closePage, moveInArea, openPages, readPageStack } from './page-stack';
import type { AreaSwitchInput } from './page-stack.domain';

export function showArea(
  input: AreaSwitchInput,
  area: AreaName,
  closedKeys: readonly string[] = []
): void {
  const { container, latestMemory, findLeaveGuards } = input;
  const stack = readPageStack(container);
  const memory = latestMemory.current;
  const move = toAreaMove({ stack, memory, area, closedKeys });

  if (move.type !== 'showPages') {
    moveInArea(container, move);
    return;
  }

  const { routes } = toAreaStack(stack, memory);
  const blockingPages = routes.filter(({ key = '' }) => !closedKeys.includes(key));
  const [guard] = findLeaveGuards(blockingPages);

  if (guard !== undefined) {
    guard.ask({ onLeave: () => showArea(input, area, [...closedKeys, guard.pageKey]) });
    return;
  }

  openPages(container, move.pages);
}

export function askAboutHiddenPage(input: AreaSwitchInput, areaBefore: PageArea): void {
  const { container, latestMemory, findLeaveGuards } = input;
  const stack = readPageStack(container);
  const shownKeys = toAreaStack(stack, latestMemory.current).routes.map(({ key }) => key);
  const hiddenPages = stack.routes.filter(({ key }) => !shownKeys.includes(key));
  const [guard] = findLeaveGuards(hiddenPages);
  guard?.ask({
    onLeave: () => closePage(container, guard.pageKey),
    onStay: () => areaBefore !== 'none' && showArea(input, areaBefore),
  });
}
