import IterationCw from 'lucide-react-native/icons/iteration-cw';

import type { StepLoopsButtonProps } from '../step-list-row.domain';
import { StepRowButton } from './StepRowButton.component';

export function StepLoopsButton({ name, loopCount, onPress }: StepLoopsButtonProps) {
  const loops = loopCount === 1 ? '1 loop' : `${loopCount} loops`;

  return (
    <StepRowButton
      label={`Change the loop count of ${name}, ${loops}`}
      text={`Loops ${loopCount}`}
      icon={IterationCw}
      onPress={onPress}
    />
  );
}
