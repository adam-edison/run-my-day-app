import { type AreaMove, type OpenPage, toListPath, withoutKeys } from '@run-my-day/core/area-pages';
import { type Href, type NavigationState, router } from 'expo-router';

import type { PageContainer, ShowPagesAction } from './page-stack.domain';

const ROOT_PAGE = '__root';

export function toPageStack(state: NavigationState): NavigationState {
  const [root] = state.routes;
  return root?.name === ROOT_PAGE ? (root.state as NavigationState) : state;
}

export function readPageStack(container: PageContainer): NavigationState {
  const state = container.getRootState();
  return toPageStack(state);
}

export function moveInArea(container: PageContainer, move: AreaMove): void {
  if (move.type === 'goBack') {
    const { key } = readPageStack(container);
    container.dispatch({ type: 'POP', target: key, payload: { count: move.count } });
  }

  if (move.type === 'openList') {
    const pathname = toListPath(move.list);
    router.dismissTo({ pathname, params: move.list.params } as Href);
  }
}

export function openPages(container: PageContainer, pages: readonly OpenPage[]): void {
  showPages(container, { pages, isNewVisit: true });
}

export function reopenPages(container: PageContainer, closedKeys: readonly string[]): void {
  const { routes } = readPageStack(container);
  const pages = routes.map(page => (closedKeys.includes(page.key) ? withoutKeys(page) : page));
  showPages(container, { pages, isNewVisit: false });
}

function showPages(container: PageContainer, payload: ShowPagesAction['payload']): void {
  const { key } = readPageStack(container);
  const action: ShowPagesAction = { type: 'SHOW_PAGES', target: key, payload };
  container.dispatch(action);
}
