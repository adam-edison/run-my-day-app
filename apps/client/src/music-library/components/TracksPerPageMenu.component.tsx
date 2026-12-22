import { tracksPerPageChoices } from '@run-my-day/core/library-screen';

import { ChoiceMenuButton } from '../../list-query/components/ChoiceMenuButton.component';
import { useTracksPerPage } from '../hooks/use-tracks-per-page.hook';
import type { TracksPerPageMenuProps } from '../music-library.domain';

export function TracksPerPageMenu({ unit = '' }: TracksPerPageMenuProps) {
  const { tracksPerPage, chooseTracksPerPage } = useTracksPerPage();
  const choices = tracksPerPageChoices.map(choice => ({
    value: String(choice),
    label: `${choice}${unit}`,
  }));

  return (
    <ChoiceMenuButton
      label="Tracks per page"
      value={String(tracksPerPage)}
      choices={choices}
      onChoose={value => {
        const chosen = tracksPerPageChoices.find(choice => String(choice) === value);
        chooseTracksPerPage(chosen ?? tracksPerPage);
      }}
    />
  );
}
