import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';

import { IconButton } from '../../form/components/IconButton.component';
import type { PlanArrowsProps } from '../task-view-plan.domain';
import { PLAN_ARROW_LABELS } from '../task-view-plan.messages';

export function PlanArrows({ span, canMoveBack, canMoveForward, onMove }: PlanArrowsProps) {
  const { back, forward } = PLAN_ARROW_LABELS[span];

  return (
    <>
      <IconButton
        label={back}
        icon={ChevronLeft}
        isInBar
        disabled={!canMoveBack}
        onPress={() => onMove(-1)}
      />
      <IconButton
        label={forward}
        icon={ChevronRight}
        isInBar
        disabled={!canMoveForward}
        onPress={() => onMove(1)}
      />
    </>
  );
}
