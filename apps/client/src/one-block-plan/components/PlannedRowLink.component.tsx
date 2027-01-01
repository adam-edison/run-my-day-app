import { View } from 'react-native';

import { RowLink } from '../../navigation/components/RowLink.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily } from '../../theme/theme.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import { noFitLineHeight } from '../one-block-items.helpers';
import type { PlannedRowLinkProps } from '../one-block-plan.domain';
import { DOES_NOT_FIT_TEXT, toPlannedRowLabel } from '../one-block-plan.messages';

export function PlannedRowLink({ row, style, titleStyle }: PlannedRowLinkProps) {
  const styles = useStyles();
  const { title, timeText, routineId, taskId, doesFit } = row;
  const id = routineId ?? taskId;

  return (
    <RowLink
      pathname={routineId === null ? '/tasks/[id]' : '/routines/[id]'}
      id={id ?? ''}
      label={toPlannedRowLabel(row)}
      isDisabled={id === null}
      style={[styles.link, style]}
    >
      <View style={styles.name}>
        <ThemedText numberOfLines={2} style={[styles.title, titleStyle]}>
          {title}
        </ThemedText>
        {!doesFit && <ThemedText style={styles.noFit}>{DOES_NOT_FIT_TEXT}</ThemedText>}
      </View>
      <ThemedText variant="muted" numberOfLines={1} style={styles.time}>
        {timeText}
      </ThemedText>
    </RowLink>
  );
}

const useStyles = themedStyles(colors => ({
  link: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { flex: 1, minWidth: 0 },
  title: { fontFamily: fontFamily.semibold },
  noFit: { color: colors.destructive, fontSize: 12, lineHeight: noFitLineHeight },
  time: { flexShrink: 0, fontSize: 13.5, lineHeight: 18 },
}));
