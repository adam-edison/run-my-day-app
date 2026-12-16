import { toRoutineStepSummaryText } from '@run-my-day/core/routine';
import { View } from 'react-native';

import { RowLink } from '../../navigation/components/RowLink.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight, spacing } from '../../theme/theme.domain';
import type { IncludedRoutineRowProps } from '../routine.domain';
import { RoutineIcon } from './RoutineIcon.component';

export function IncludedRoutineRow({ routine, leading, isLinkDisabled }: IncludedRoutineRowProps) {
  const styles = useStyles();
  const caption = `Included routine · ${toRoutineStepSummaryText(routine.entries)}`;
  const content = (
    <>
      <RoutineIcon />
      <View style={styles.details}>
        <ThemedText numberOfLines={1} style={styles.name}>
          {routine.name}
        </ThemedText>
        <ThemedText numberOfLines={1} variant="muted" style={styles.caption}>
          {caption}
        </ThemedText>
      </View>
    </>
  );

  return (
    <View style={styles.row}>
      {leading}
      <RowLink
        href={{ pathname: '/routines/[id]', params: { id: routine.id } }}
        label={`${routine.name}, ${caption}`}
        isDisabled={isLinkDisabled}
        style={styles.content}
      >
        {content}
      </RowLink>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: rowMinHeight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingRight: spacing.lg,
  },
  details: { flex: 1 },
  name: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
  caption: { fontSize: fontSize.caption },
}));
