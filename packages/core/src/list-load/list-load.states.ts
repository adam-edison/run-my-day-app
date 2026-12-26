export const listLoadStates = {
  loading: {
    invoke: { src: 'loadList' },
    on: {
      loaded: { target: 'ready', actions: 'recordLoadedList' },
      loadFailed: 'loadFailed',
      refreshed: { target: 'loading', reenter: true },
    },
  },
  loadFailed: { on: { refreshed: 'loading' } },
  ready: { on: { refreshed: 'loading' } },
} as const;
