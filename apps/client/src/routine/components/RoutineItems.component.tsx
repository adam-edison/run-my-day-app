import { toRoutineSummaryText } from '@run-my-day/core/routine';
import { Link } from 'expo-router';
import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight, spacing } from '../../theme/theme.domain';
import type { RoutineItemsProps } from '../routine.domain';
import { RoutineIcon } from './RoutineIcon.component';

export function RoutineItems({ routines }: RoutineItemsProps) {
  const styles = useStyles();

  return (
    <View role="list" aria-label="Routines" style={styles.list}>
      {routines.map(routine => (
        <View key={routine.id} role="listitem">
          <Link href={{ pathname: '/routines/[id]', params: { id: routine.id } }} asChild>
            <Pressable aria-label={routine.name} style={styles.row}>
              <RoutineIcon />
              <View style={styles.details}>
                <ThemedText style={styles.name}>{routine.name}</ThemedText>
                <ThemedText variant="muted" style={styles.summary}>
                  {toRoutineSummaryText(routine.entries)}
                </ThemedText>
              </View>
            </Pressable>
          </Link>
        </View>
      ))}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  list: { gap: spacing.sm },
  row: {
    minHeight: rowMinHeight,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.popover,
    borderColor: colors.border,
    borderRadius: radius.row,
    borderWidth: 1,
  },
  details: { flex: 1 },
  name: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
  summary: { fontSize: fontSize.caption },
}));
