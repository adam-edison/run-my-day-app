import { toPageAreas, toShownArea } from './area-memory.helpers';
import {
  type AreaMemory,
  type AreaMove,
  type AreaMoveInput,
  landingPages,
  type OpenPage,
  type PageArea,
  type PageStack,
} from './area-pages.domain';
import {
  isListPage,
  isSamePage,
  toPathArea,
  toRememberedPages,
  toShownPages,
  withListBelow,
  withoutKeys,
} from './open-page.helpers';

export function toAreaMove(input: AreaMoveInput): AreaMove {
  const { stack, memory, area } = input;
  const isShown = toShownArea(stack, memory) === area;
  const segment = toAreaStack(stack, memory).routes;
  const areas = toPageAreas(segment, memory);
  const isTarget = isShown ? isListPage : isAreaPage;
  const index = areas.at(-1) === area ? segment.map(page => isTarget(page)).lastIndexOf(true) : -1;

  if (index !== -1) {
    const count = segment.length - 1 - index;
    return count === 0 ? { type: 'stay' } : { type: 'goBack', count };
  }

  return isShown
    ? { type: 'openList', list: memory.areas[area]?.list ?? { name: landingPages[area] } }
    : toShownMove(input);
}

export function toAreaStack(stack: PageStack, memory: AreaMemory): PageStack {
  const pages = toShownPages(stack);
  const areas = toPageAreas(pages, memory);
  const start = areas.map(area => area === areas.at(-1)).lastIndexOf(false) + 1;
  const routes = pages.slice(start);
  return { index: routes.length - 1, routes };
}

export function hasPageBelow(stack: PageStack, memory: AreaMemory): boolean {
  const { routes } = toAreaStack(stack, memory);
  return routes.length > 1 || routes.some(hasInnerPageBelow);
}

function toShownMove({ stack, memory, area, closedKeys }: AreaMoveInput): AreaMove {
  const shownPages = toShownPages(stack);
  const areas = toPageAreas(shownPages, memory);
  const openPages = toPagesWhere(shownPages, areas, pageArea => pageArea === area);
  const otherPages = toPagesWhere(shownPages, areas, pageArea => pageArea !== area);
  const leftPages = memory.areas[area]?.pages ?? [];
  const areaPages = leftPages.map(
    page =>
      openPages.find(open => open.key === page.key && isSamePage(open, page)) ?? withoutKeys(page)
  );
  const keptPages = otherPages.map(page =>
    closedKeys.includes(page.key ?? '') ? withoutKeys(page) : page
  );
  return { type: 'showPages', pages: [...keptPages, ...withListBelow(areaPages, area)] };
}

function toPagesWhere(
  pages: readonly OpenPage[],
  areas: readonly PageArea[],
  isWanted: (area: PageArea) => boolean
): OpenPage[] {
  const wanted = pages.filter((_, at) => isWanted(areas[at] ?? 'none'));
  return toRememberedPages(wanted);
}

function isAreaPage(page: OpenPage): boolean {
  return toPathArea(page) !== 'none';
}

function hasInnerPageBelow({ state }: OpenPage): boolean {
  const innerPages = state === undefined ? [] : toShownPages(state);
  return innerPages.length > 1 || innerPages.some(hasInnerPageBelow);
}
