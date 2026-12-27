import ListMusic from 'lucide-react-native/icons/list-music';

import { SettingChoiceRow } from '../../form/components/SettingChoiceRow.component';
import { useTracksPerPageChoice } from '../hooks/use-tracks-per-page-choice.hook';

export function TracksPerPageRow() {
  const { label, choices, value, onChoose } = useTracksPerPageChoice();

  return (
    <SettingChoiceRow
      icon={ListMusic}
      label={label}
      valueText={value}
      choices={choices}
      selectedValue={value}
      onChoose={onChoose}
    />
  );
}
