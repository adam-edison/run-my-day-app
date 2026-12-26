import {
  readDeleteRequest,
  readListRequest,
  readSaveRequest,
} from './comment-list-changes.helpers';

export const autosaveRegion = {
  initial: 'saved',
  on: {
    commentStarted: { target: '.settling', actions: 'recordStart' },
    draftsRestored: { target: '.settling', actions: 'recordRestored' },
    textChanged: [
      { guard: 'isTypedText', target: '.waiting', reenter: true, actions: 'recordText' },
      { target: '.settling', actions: 'recordText' },
    ],
    commentLeft: { actions: 'recordLeft' },
    commentsClosed: { actions: 'recordClosed' },
    deleteRefused: '.settling',
    deleteUnconfirmed: '.settling',
  },
  states: {
    saved: {},
    waiting: {
      after: { typedChangeSaveDelay: 'settling' },
      on: {
        leaveRequested: 'settling',
        commentLeft: { target: 'settling', actions: 'recordLeft' },
      },
    },
    settling: {
      always: [
        { guard: 'hasSendableDraft', target: 'saving' },
        { guard: 'hasUnsavedDraft', target: 'refused' },
        { target: 'saved', actions: 'clearRefusal' },
      ],
    },
    saving: {
      entry: 'recordSent',
      invoke: { src: 'saveComment', input: readSaveRequest },
      on: {
        commentStarted: { actions: 'recordStart' },
        draftsRestored: { actions: 'recordRestored' },
        textChanged: { actions: 'recordText' },
        saved: { target: 'settling', actions: 'recordSaved' },
        saveRefused: { target: 'settling', actions: 'recordSaveRefusal' },
        saveUnconfirmed: 'retrying',
        deleteRefused: {},
        deleteUnconfirmed: {},
      },
    },
    retrying: {
      after: { retryDelay: 'settling' },
      exit: 'countRetry',
      on: {
        commentStarted: { actions: 'recordStart' },
        textChanged: { actions: 'recordText' },
      },
    },
    refused: {
      entry: 'showRefusal',
      always: { guard: 'hasNoUnsavedDraft', target: 'settling' },
    },
  },
} as const;

export const deletionRegion = {
  initial: 'closed',
  states: {
    closed: {
      on: {
        deleteRequested: { guard: 'isShownComment', target: 'confirming', actions: 'openDelete' },
      },
    },
    confirming: {
      on: {
        deleteCanceled: { target: 'closed', actions: 'closeDelete' },
        deleteConfirmed: { target: 'deleting', actions: 'startDelete' },
      },
    },
    deleting: {
      invoke: { src: 'deleteComment', input: readDeleteRequest },
      on: {
        deleted: { target: 'closed', actions: ['recordDeleted', 'closeDelete'] },
        deleteRefused: { target: 'closed', actions: ['recordDeleteProblem', 'closeDelete'] },
        deleteUnconfirmed: { target: 'closed', actions: ['recordDeleteProblem', 'closeDelete'] },
      },
    },
  },
} as const;

export const refreshRegion = {
  initial: 'current',
  states: {
    current: { on: { changeNoticed: 'outdated' } },
    outdated: { always: { guard: 'isNothingSending', target: 'reading' } },
    reading: {
      always: { guard: 'isSending', target: 'outdated' },
      invoke: { src: 'loadComments', input: readListRequest },
      on: {
        changeNoticed: { target: 'reading', reenter: true },
        loaded: { target: 'current', actions: 'recordRefreshedComments' },
        loadRefused: 'current',
        loadFailed: 'waiting',
      },
    },
    waiting: {
      after: { refreshRetryDelay: 'outdated' },
      on: { changeNoticed: 'outdated' },
    },
  },
} as const;

export const leaveRegion = {
  initial: 'staying',
  states: {
    staying: { on: { leaveRequested: 'leaving' } },
    leaving: {
      always: [
        { guard: 'isSettled', target: 'staying', actions: 'announceReadyToLeave' },
        { guard: 'isUnsent', target: 'confirming' },
      ],
    },
    confirming: {
      always: { guard: 'isSettled', target: 'staying', actions: 'announceReadyToLeave' },
      on: {
        leaveCanceled: 'staying',
        changesDiscarded: { target: 'staying', actions: ['dropDrafts', 'announceReadyToLeave'] },
      },
    },
  },
} as const;
