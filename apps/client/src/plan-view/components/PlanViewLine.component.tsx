import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { StyleSheet } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { PageLine } from '../../layout/components/PageLine.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily } from '../../theme/theme.domain';
import type { PlanViewLineProps } from '../plan-view.domain';
import { PLAN_VIEW_ARROW_LABELS } from '../plan-view.messages';

export function PlanViewLine({ page, span, onMove }: PlanViewLineProps) {
  const { title, canMoveBack, canMoveForward } = page;
  const arrows = PLAN_VIEW_ARROW_LABELS[span];

  return (
    <PageLine>
      <ThemedText role="heading" aria-level={2} numberOfLines={1} style={styles.title}>
        {title}
      </ThemedText>
      {arrows !== null && (
        <>
          <IconButton
            label={arrows.back}
            icon={ChevronLeft}
            isInBar
            disabled={!canMoveBack}
            onPress={() => onMove(-1)}
          />
          <IconButton
            label={arrows.forward}
            icon={ChevronRight}
            isInBar
            disabled={!canMoveForward}
            onPress={() => onMove(1)}
          />
        </>
      )}
    </PageLine>
  );
}

const styles = StyleSheet.create({
  title: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold, fontSize: 15.5 },
});
