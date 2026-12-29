import { assertEvent, assign, fromCallback, setup } from 'xstate';

import { toEditedListFilter } from '../list-query/filter-edits.helpers';
import { toEditedSorts } from '../list-query/sort-edits.helpers';
import type {
  LibraryScreenContext,
  LibraryScreenEvent,
  LibraryScreenMachineTypes,
  LibraryScreenPorts,
} from './library-screen.domain';
import { toLibraryTracks } from './library-tracks.helpers';
import { trackFieldSet } from './track-fields.helpers';

const FIRST_PAGE = 1;

const emptyQuery: Pick<LibraryScreenContext, 'filter' | 'sorts' | 'pageNumber'> = {
  filter: { type: 'group', match: 'all', conditions: [] },
  sorts: [],
  pageNumber: FIRST_PAGE,
};

const initialContext: LibraryScreenContext = {
  tracks: [],
  dayAndTimeHistory: [],
  list: 'track',
  search: '',
  ...emptyQuery,
};

export function createLibraryScreenMachine(ports: LibraryScreenPorts) {
  return setup({
    types: {} as LibraryScreenMachineTypes,
    actors: { loadTracks: createTracksLoadRequest(ports) },
    actions: {
      recordTracks: assign(({ event }) => {
        assertEvent(event, 'loaded');
        const { dayAndTimeHistory } = event;
        return { tracks: toLibraryTracks(event.tracks), dayAndTimeHistory };
      }),
      recordList: assign(({ event }) => {
        assertEvent(event, 'listChosen');
        return { list: event.list };
      }),
      recordSearch: assign(({ context, event }) => {
        assertEvent(event, 'searched');
        const pageNumber = context.list === 'track' ? FIRST_PAGE : context.pageNumber;
        return { search: event.search, pageNumber };
      }),
      recordFilter: assign(({ context, event }) => {
        assertEvent(event, 'filterEdited');
        const filter = toEditedListFilter(trackFieldSet, context.filter, event.edit);
        return { filter, pageNumber: FIRST_PAGE };
      }),
      recordSorts: assign(({ context, event }) => {
        assertEvent(event, 'sortsEdited');
        return { sorts: toEditedSorts(context.sorts, event.edit), pageNumber: FIRST_PAGE };
      }),
      clearQuery: assign(emptyQuery),
      recordPage: assign(({ event }) => {
        assertEvent(event, 'pageChosen');
        return { pageNumber: event.pageNumber };
      }),
      returnToFirstPage: assign({ pageNumber: FIRST_PAGE }),
    },
  }).createMachine({
    context: initialContext,
    initial: 'loading',
    on: {
      listChosen: { actions: 'recordList' },
      searched: { actions: 'recordSearch' },
      filterEdited: { actions: 'recordFilter' },
      sortsEdited: { actions: 'recordSorts' },
      queryCleared: { actions: 'clearQuery' },
      pageChosen: { actions: 'recordPage' },
      tracksPerPageChanged: { actions: 'returnToFirstPage' },
    },
    states: {
      loading: {
        invoke: { src: 'loadTracks' },
        on: {
          loaded: { target: 'ready', actions: 'recordTracks' },
          loadFailed: 'loadFailed',
          refreshed: { target: 'loading', reenter: true },
        },
      },
      loadFailed: { on: { refreshed: 'loading' } },
      ready: { on: { refreshed: 'refreshing' } },
      refreshing: {
        invoke: { src: 'loadTracks' },
        on: {
          loaded: { target: 'ready', actions: 'recordTracks' },
          loadFailed: 'loadFailed',
          refreshed: { target: 'refreshing', reenter: true },
        },
      },
    },
  });
}

function createTracksLoadRequest(ports: LibraryScreenPorts) {
  return fromCallback<LibraryScreenEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptTracksLoad(ports, controller.signal);
    void answer.then(event => {
      if (!controller.signal.aborted) {
        sendBack(event);
      }
    });

    return () => controller.abort();
  });
}

async function attemptTracksLoad(
  { catalog, dayAndTimeApi }: LibraryScreenPorts,
  signal: AbortSignal
): Promise<LibraryScreenEvent> {
  try {
    const lists = [catalog.listTracks(), dayAndTimeApi.listDayAndTimeHistory(signal)] as const;
    const [tracks, dayAndTimeHistory] = await Promise.all(lists);
    return { type: 'loaded', tracks, dayAndTimeHistory };
  } catch {
    return { type: 'loadFailed' };
  }
}
