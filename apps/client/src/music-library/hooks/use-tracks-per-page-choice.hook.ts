import { toTracksPerPage, tracksPerPageChoices } from '@run-my-day/core/library-screen';

import { useTracksPerPage } from './use-tracks-per-page.hook';

const choices = tracksPerPageChoices.map(choice => ({
  value: String(choice),
  label: `${choice} per page`,
}));

export function useTracksPerPageChoice() {
  const { tracksPerPage, chooseTracksPerPage } = useTracksPerPage();

  return {
    label: 'Tracks per page',
    choices,
    value: String(tracksPerPage),
    onChoose(value: string): void {
      const chosen = toTracksPerPage(value);
      chooseTracksPerPage(chosen);
    },
  };
}
