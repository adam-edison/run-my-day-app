import { toTracksPerPage, tracksPerPageChoices } from '@run-my-day/core/library-screen';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import type { Choice } from '../../form/form.domain';
import { useTracksPerPage } from '../hooks/use-tracks-per-page.hook';

const choices: Choice[] = tracksPerPageChoices.map(choice => ({
  value: String(choice),
  label: String(choice),
}));

export function TracksPerPageSetting() {
  const { tracksPerPage, chooseTracksPerPage } = useTracksPerPage();

  return (
    <ChoiceField
      label="Tracks per page"
      choices={choices}
      selectedValue={String(tracksPerPage)}
      emptyLabel="Choose a number"
      disabled={false}
      onChoose={value => {
        const chosen = toTracksPerPage(value);
        chooseTracksPerPage(chosen);
      }}
    />
  );
}
