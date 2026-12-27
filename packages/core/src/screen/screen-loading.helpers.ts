export function toScreenLoadingStates<Load extends string, Action extends string>(
  load: Load,
  recordLoaded: Action
) {
  return {
    loading: {
      invoke: { src: load },
      on: {
        loaded: { target: 'ready', actions: recordLoaded },
        loadFailed: 'loadFailed',
        refreshed: { target: 'loading', reenter: true },
      },
    },
    loadFailed: { on: { refreshed: 'loading' } },
    ready: { on: { refreshed: 'loading' } },
  } as const;
}

export function toScreenRefreshingStates<Load extends string, Action extends string>(
  load: Load,
  recordLoaded: Action
) {
  const { loading, loadFailed } = toScreenLoadingStates(load, recordLoaded);

  return {
    loading,
    loadFailed,
    ready: { on: { refreshed: 'refreshing' } },
    refreshing: {
      invoke: { src: load },
      on: { ...loading.on, refreshed: { target: 'refreshing', reenter: true } },
    },
  } as const;
}
