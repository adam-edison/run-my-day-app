import { toRoutineSummaryText } from '@run-my-day/core/routine';
import Play from 'lucide-react-native/icons/play';
import { Link, router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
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
        <View key={routine.id} role="listitem" style={styles.row}>
          <Link href={{ pathname: '/routines/[id]', params: { id: routine.id } }} asChild>
            <Pressable aria-label={routine.name} style={styles.link}>
              <RoutineIcon />
              <View style={styles.details}>
                <ThemedText style={styles.name}>{routine.name}</ThemedText>
                <ThemedText variant="muted" style={styles.summary}>
                  {toRoutineSummaryText(routine.entries)}
                </ThemedText>
              </View>
            </Pressable>
          </Link>
          <IconButton
            label={`Start ${routine.name}`}
            icon={Play}
            onPress={() => startRun(routine.id)}
          />
        </View>
      ))}
    </View>
  );
}

function startRun(id: string): void {
  router.push({ pathname: '/routines/[id]/run', params: { id } });
}

const useStyles = themedStyles(colors => ({
  list: { gap: spacing.sm },
  row: {
    minHeight: rowMinHeight,
    paddingRight: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.popover,
    borderColor: colors.border,
    borderRadius: radius.row,
    borderWidth: 1,
  },
  link: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    paddingVertical: spacing.sm,
    paddingLeft: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.row,
  },
  details: { flex: 1 },
  name: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
  summary: { fontSize: fontSize.caption },
}));
