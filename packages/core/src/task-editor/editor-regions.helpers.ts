export function toLoadingStates<Load extends string, Input>(load: Load, input: Input) {
  return {
    loading: {
      invoke: { src: load, input },
      on: {
        loaded: { target: 'open', actions: 'recordLoadedDraft' },
        loadRefused: { target: 'loadFailed', actions: 'recordRefusal' },
        loadFailed: 'loadFailed',
      },
    },
    loadFailed: { on: { retried: { target: 'loading', actions: 'clearErrors' } } },
  } as const;
}

export function toAutosaveRegion<Done extends string, Save extends string, Input>(
  done: Done,
  save: Save,
  input: Input
) {
  return {
    initial: 'saved',
    on: {
      draftChanged: [
        { guard: 'isEventDraftInvalid', target: '.invalid', actions: 'recordDraft' },
        { guard: 'isTypedChange', target: '.waiting', actions: 'recordDraft' },
        { target: '.saving', actions: 'recordDraft' },
      ],
    },
    states: {
      saved: {
        always: { guard: 'isLeaving', target: done },
        on: { leaveRequested: done },
      },
      waiting: {
        after: { typedChangeSaveDelay: 'saving' },
        on: {
          draftChanged: {
            guard: 'isValidTypedChange',
            target: 'waiting',
            reenter: true,
            actions: 'recordDraft',
          },
          leaveRequested: { target: 'saving', actions: 'markLeaving' },
        },
      },
      saving: {
        entry: 'recordSaving',
        invoke: { src: save, input },
        on: {
          draftChanged: { actions: ['recordDraft', 'markPendingChange'] },
          leaveRequested: { actions: 'markLeaving' },
          saved: [
            { guard: 'hasPendingChange', target: 'resuming', actions: 'recordSaved' },
            { target: 'saved', actions: 'recordSaved' },
          ],
          saveRefused: { target: 'refused', actions: 'recordRefusal' },
          saveUnconfirmed: 'retrying',
        },
      },
      resuming: {
        always: [{ guard: 'isDraftInvalid', target: 'invalid' }, { target: 'saving' }],
      },
      invalid: {},
      retrying: { after: { retryDelay: 'resuming' }, exit: 'countRetry' },
      refused: {},
    },
  } as const;
}
