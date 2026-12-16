import { toRoutineSummaryText } from '@run-my-day/core/routine';
import Play from 'lucide-react-native/icons/play';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { Link, router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import {
  fontFamily,
  fontSize,
  iconStrokeWidth,
  radius,
  rowMinHeight,
  spacing,
} from '../../theme/theme.domain';
import type { RoutineItemsProps } from '../routine.domain';

const ICON_CIRCLE_SIZE = 32;

export function RoutineItems({ routines }: RoutineItemsProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View role="list" aria-label="Routines" style={styles.list}>
      {routines.map(routine => (
        <View key={routine.id} role="listitem" style={styles.row}>
          <Link href={{ pathname: '/routines/[id]', params: { id: routine.id } }} asChild>
            <Pressable aria-label={routine.name} style={styles.link}>
              <View style={styles.iconCircle}>
                <RefreshCw
                  size={16}
                  color={colors.accentForeground}
                  strokeWidth={iconStrokeWidth}
                  aria-hidden
                />
              </View>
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
  iconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    width: ICON_CIRCLE_SIZE,
    height: ICON_CIRCLE_SIZE,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  details: { flex: 1 },
  name: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
  summary: { fontSize: fontSize.caption },
}));
