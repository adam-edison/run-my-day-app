import type { PageRouter, ShowPagesAction } from './page-stack.domain';

export function pageStackRouter(original: PageRouter): Pick<PageRouter, 'getStateForAction'> {
  return {
    getStateForAction(state, action, options) {
      if (!isShowPages(action)) {
        return original.getStateForAction(state, action, options);
      }

      const { pages, isNewVisit } = action.payload;
      const payload = { ...state, index: pages.length - 1, routes: pages, stale: false };
      const reset = { ...action, type: 'RESET', payload };
      const result = original.getStateForAction(state, reset, options);

      if (result === null || typeof result !== 'object') {
        return result;
      }

      return { ...result, browserHistory: isNewVisit ? { type: 'push' } : undefined };
    },
  };
}

function isShowPages(action: { type: string }): action is ShowPagesAction {
  return action.type === 'SHOW_PAGES';
}
