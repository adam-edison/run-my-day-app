import type { BackLabelInput, NavigationScreens, PreviousScreen } from './navigation.domain';

export const ROUTINE_PAGE = 'routines/[id]/(editor)';

const placeNames: Partial<Record<string, string>> = {
  schedule: 'the schedule',
  'routines/index': 'routines',
  'routines/[id]/run': 'the run',
  'blocks/index': 'blocks',
  'blocks/archived': 'the archived blocks',
  'blocks/[id]/(editor)': 'the block',
  'blocks/[id]/plan': 'the plan',
  'tasks/index': 'tasks',
  'tasks/[id]': 'the task',
  'tasks/views/[id]/plan': 'the plan',
  'history/index': 'history',
  'library/index': 'the library',
  'playlists/index': 'playlists',
  'playlists/archived': 'the archived playlists',
  sounds: 'sounds',
  'settings/index': 'settings',
};

export function toPreviousScreen(state: NavigationScreens | undefined): PreviousScreen | null {
  if (state === undefined) {
    return null;
  }

  const { routes } = state;
  const index = state.index ?? routes.length - 1;
  const inner = routes[index]?.state;

  if (routes.length === 1 && inner !== undefined) {
    return toPreviousScreen(inner);
  }

  const previous = routes[index - 1];
  const id = previous?.params?.id;
  return previous === undefined
    ? null
    : { name: previous.name, id: typeof id === 'string' ? id : null };
}

export function toBackLabel(
  screen: PreviousScreen | null,
  { fallback, names }: BackLabelInput
): string {
  if (screen === null) {
    return `Back to ${fallback}`;
  }

  const routineName = screen.id === null ? undefined : names.get(screen.id);
  const place = screen.name === ROUTINE_PAGE ? routineName : placeNames[screen.name];
  return place === undefined ? 'Back' : `Back to ${place}`;
}
