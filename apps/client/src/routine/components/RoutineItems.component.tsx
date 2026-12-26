import { toRoutineSummaryText } from '@run-my-day/core/routine';
import Play from 'lucide-react-native/icons/play';
import { Link, router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { RowListItem } from '../../layout/components/RowListItem.component';
import { cardPadding } from '../../layout/layout.domain';
import { useRunStart } from '../../routine-run/hooks/use-routine-run.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { RoutineItemsProps } from '../routine.domain';
import { RoutineIcon } from './RoutineIcon.component';

export function RoutineItems({ routines }: RoutineItemsProps) {
  const styles = useStyles();
  const startRun = useRunStart();

  return (
    <View role="list" aria-label="Routines">
      {routines.map((routine, index) => (
        <RowListItem key={routine.id} index={index} style={styles.row}>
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
            onPress={() => {
              startRun(routine.id);
              openRun(routine.id);
            }}
          />
        </RowListItem>
      ))}
    </View>
  );
}

function openRun(id: string): void {
  router.push({ pathname: '/routines/[id]/run', params: { id } });
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingLeft: 0,
    paddingRight: spacing.sm,
  },
  link: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    paddingVertical: spacing.sm,
    paddingLeft: cardPadding,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  details: { flex: 1 },
  name: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
  summary: { fontSize: fontSize.caption },
}));
