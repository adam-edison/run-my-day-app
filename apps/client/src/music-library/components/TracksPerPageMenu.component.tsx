import { ChoiceMenuButton } from '../../list-query/components/ChoiceMenuButton.component';
import { useTracksPerPageChoice } from '../hooks/use-tracks-per-page-choice.hook';

export function TracksPerPageMenu() {
  return <ChoiceMenuButton {...useTracksPerPageChoice()} />;
}
