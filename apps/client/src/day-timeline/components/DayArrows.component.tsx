import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';

import { IconButton } from '../../form/components/IconButton.component';
import type { DayArrowsProps } from '../day-timeline.domain';

export function DayArrows({ hasPreviousDay, hasNextDay, onMove }: DayArrowsProps) {
  return (
    <>
      <IconButton
        label="Previous day"
        icon={ChevronLeft}
        isInBar
        disabled={!hasPreviousDay}
        onPress={() => onMove(-1)}
      />
      <IconButton
        label="Next day"
        icon={ChevronRight}
        isInBar
        disabled={!hasNextDay}
        onPress={() => onMove(1)}
      />
    </>
  );
}
