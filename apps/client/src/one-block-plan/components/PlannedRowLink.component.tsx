import { StyleSheet } from 'react-native';

import { RowLink } from '../../navigation/components/RowLink.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily } from '../../theme/theme.domain';
import type { PlannedRowLinkProps } from '../one-block-plan.domain';
import { toPlannedRowLabel } from '../one-block-plan.messages';

export function PlannedRowLink({ row, style, titleStyle }: PlannedRowLinkProps) {
  const { title, timeText, routineId, taskId } = row;
  const id = routineId ?? taskId;

  return (
    <RowLink
      pathname={routineId === null ? '/tasks/[id]' : '/routines/[id]'}
      id={id ?? ''}
      label={toPlannedRowLabel(row)}
      isDisabled={id === null}
      style={[styles.link, style]}
    >
      <ThemedText numberOfLines={2} style={[styles.title, titleStyle]}>
        {title}
      </ThemedText>
      <ThemedText variant="muted" numberOfLines={1} style={styles.time}>
        {timeText}
      </ThemedText>
    </RowLink>
  );
}

const styles = StyleSheet.create({
  link: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold },
  time: { flexShrink: 0, fontSize: 13.5, lineHeight: 18 },
});
