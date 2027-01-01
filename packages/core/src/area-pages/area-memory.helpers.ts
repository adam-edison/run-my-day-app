import type { AreaMemory, OpenPage, PageArea, PageStack } from './area-pages.domain';
import {
  isListPage,
  isSamePage,
  toPathArea,
  toRememberedPages,
  toShownPages,
} from './open-page.helpers';

export function toPageAreas(pages: readonly OpenPage[], memory: AreaMemory): PageArea[] {
  const areas: PageArea[] = [];

  for (const page of pages) {
    const areaBelow = areas.at(-1) ?? 'none';
    const openedFrom = areaBelow === 'none' ? findRememberedArea(page, memory) : areaBelow;
    const pathArea = toPathArea(page);
    areas.push(isListPage(page) || openedFrom === 'none' ? pathArea : openedFrom);
  }

  return areas;
}

export function toShownArea(stack: PageStack, memory: AreaMemory): PageArea {
  const pages = toShownPages(stack);
  const areas = toPageAreas(pages, memory);
  const isInArea = pages.slice(-1).some(page => toPathArea(page) !== 'none');
  return isInArea ? (areas.at(-1) ?? 'none') : 'none';
}

export function rememberPages(memory: AreaMemory, stack: PageStack): AreaMemory {
  const shown = toShownArea(stack, memory);
  const shownPages = toShownPages(stack);
  const areas = toPageAreas(shownPages, memory);
  const areaPages = shownPages.filter((_, at) => areas[at] === shown);
  const pages = toRememberedPages(areaPages);
  const [firstPage] = pages;

  if (shown === 'none' || firstPage === undefined) {
    return memory;
  }

  const left = memory.areas[shown];
  const wasOpen = left?.pages.some(page => isSamePage(page, firstPage)) ?? false;
  const keptList = wasOpen ? left?.list : null;
  const list = pages.filter(page => isListPage(page)).at(-1) ?? keptList ?? null;
  const next = { shown, areas: { ...memory.areas, [shown]: { list, pages } } };
  return JSON.stringify(next) === JSON.stringify(memory) ? memory : next;
}

export function withKnownPages(memory: AreaMemory, pageNames: readonly string[]): AreaMemory {
  const entries = Object.entries(memory.areas).map(([area, { list, pages }]) => [
    area,
    {
      list: list !== null && pageNames.includes(list.name) ? list : null,
      pages: pages.filter(({ name }) => pageNames.includes(name)),
    },
  ]);
  const areas: AreaMemory['areas'] = Object.fromEntries(entries);
  return { ...memory, areas };
}

function findRememberedArea(page: OpenPage, { shown, areas }: AreaMemory): PageArea {
  const names = [shown, 'Home', 'Plan', 'Progress', 'Music'] as const;
  const area = names.find(name => {
    const pages = name === 'none' ? [] : (areas[name]?.pages ?? []);
    return pages.some(left => isSamePage(left, page));
  });
  return area ?? 'none';
}
