import { toTracksPerPage, tracksPerPageChoices } from '@run-my-day/core/library-screen';

import { ChoiceMenuButton } from '../../list-query/components/ChoiceMenuButton.component';
import { useTracksPerPage } from '../hooks/use-tracks-per-page.hook';

const choices = tracksPerPageChoices.map(choice => ({
  value: String(choice),
  label: `${choice} per page`,
}));

export function TracksPerPageMenu() {
  const { tracksPerPage, chooseTracksPerPage } = useTracksPerPage();

  return (
    <ChoiceMenuButton
      label="Tracks per page"
      value={String(tracksPerPage)}
      choices={choices}
      onChoose={value => {
        const chosen = toTracksPerPage(value);
        chooseTracksPerPage(chosen);
      }}
    />
  );
}
