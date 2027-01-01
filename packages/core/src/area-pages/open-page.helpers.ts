import {
  type AreaName,
  folderAreas,
  innerPagesBelow,
  landingPages,
  listPages,
  type OpenPage,
  type PageArea,
  type PageStack,
} from './area-pages.domain';

export function isListPage(page: OpenPage): boolean {
  return listPages.has(page.name);
}

export function isSamePage(one: OpenPage, other: OpenPage): boolean {
  return one.name === other.name && readPageIds(one) === readPageIds(other);
}

export function toShownPages({ routes, index = routes.length - 1 }: PageStack): OpenPage[] {
  return routes.slice(0, index + 1);
}

export function toPathArea({ name }: OpenPage): PageArea {
  return folderAreas[toFolder(name)] ?? 'none';
}

export function toListPath({ name }: OpenPage): string {
  const path = name.replace(/\/?index$/, '');
  return `/${path}`;
}

export function toRememberedPages(pages: readonly OpenPage[]): OpenPage[] {
  return pages
    .filter(page => toPathArea(page) !== 'none' && !isRunPage(page))
    .flatMap(withoutInnerRun);
}

export function withListBelow(pages: readonly OpenPage[], area: AreaName): OpenPage[] {
  const [firstPage, ...otherPages] = pages;

  if (firstPage === undefined) {
    return [{ name: landingPages[area] }];
  }

  if (isListPage(firstPage)) {
    return [...pages];
  }

  const folder = toFolder(firstPage.name);
  const folderList = { name: `${folder}/index` };
  const isInArea = isListPage(folderList) && toPathArea(folderList) === area;
  const list = isInArea ? folderList : { name: landingPages[area] };
  return [list, withInnerPagesBelow(firstPage), ...otherPages];
}

export function withoutKeys({ name, params, state }: OpenPage): OpenPage {
  const page = { name, ...(params !== undefined && { params }) };

  if (state === undefined) {
    return page;
  }

  const routes = state.routes.map(withoutKeys);
  return { ...page, state: { index: state.index ?? routes.length - 1, routes } };
}

function withoutInnerRun(page: OpenPage): OpenPage[] {
  if (page.state === undefined) {
    return [page];
  }

  const shownPages = toShownPages(page.state);
  const routes = shownPages.filter(inner => !isRunPage(inner));
  const isUnchanged = routes.length === page.state.routes.length;
  const state = isUnchanged ? page.state : { ...page.state, index: routes.length - 1, routes };
  return routes.length === 0 ? [] : [{ ...page, state }];
}

function withInnerPagesBelow(page: OpenPage): OpenPage {
  const [firstPage] = page.state?.routes ?? [];

  if (page.state === undefined || firstPage === undefined) {
    return page;
  }

  const names = innerPagesBelow[firstPage.name] ?? ['index'];
  const pagesBelow = names.map(name => ({ name, params: firstPage.params ?? {} }));
  const routes = [...pagesBelow, ...page.state.routes];
  return { ...page, state: { ...page.state, index: routes.length - 1, routes } };
}

function toFolder(name: string): string {
  return name.split('/')[0] ?? name;
}

function isRunPage({ name }: OpenPage): boolean {
  return name === 'run' || name.endsWith('/run');
}

function readPageIds({ name, params }: OpenPage): string {
  const values: Record<string, unknown> = { ...params };
  const parts = name.split('/').filter(part => part.startsWith('['));
  return parts.map(part => String(values[part.slice(1, -1)])).join('/');
}
