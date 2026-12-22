import {
  type RoutineRunState,
  toCountdownText,
  toOvertimeLabel,
  toOvertimeText,
  toTimeLeftLabel,
} from '@run-my-day/core/routine-run';
import { Link } from 'expo-router';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { Pressable, Text, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { RunPillProps } from '../routine-run.domain';

const MILLISECONDS_PER_SECOND = 1000;
const ICON_CIRCLE_SIZE = 44;

export function RunPill({ state, now }: RunPillProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { routineId, routineName, steps, currentIndex } = state;
  const stepTitle = steps[currentIndex]?.stepTitle ?? '';
  const time = toPillTime(state, now);

  return (
    <Link href={{ pathname: '/routines/[id]/run', params: { id: routineId } }} asChild>
      <Pressable
        aria-label={`Open the run of ${routineName}, ${stepTitle}, ${time.label}`}
        style={styles.pill}
      >
        <View style={styles.iconCircle}>
          <View style={[styles.fill, { height: `${time.fillPercent}%` }]} />
          <View>
            <RefreshCw
              size={18}
              color={colors.accentForeground}
              strokeWidth={iconStrokeWidth}
              aria-hidden
            />
          </View>
        </View>
        <View style={styles.texts}>
          <Text numberOfLines={1} style={styles.stepTitle}>
            {stepTitle}
          </Text>
          <Text numberOfLines={1} style={styles.place}>
            {`${routineName} · step ${currentIndex + 1} of ${steps.length}`}
          </Text>
        </View>
        <Text style={styles.time}>{time.text}</Text>
        <ChevronUp size={18} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      </Pressable>
    </Link>
  );
}

function toPillTime(state: RoutineRunState, now: number) {
  const { steps, currentIndex, currentEndsAt, pausedAt, isOvertime } = state;
  const leftMilliseconds = currentEndsAt - (pausedAt ?? now);
  const estimateSeconds = steps[currentIndex]?.estimateSeconds ?? 0;
  const totalMilliseconds = estimateSeconds * MILLISECONDS_PER_SECOND;
  const positiveLeft = Math.max(leftMilliseconds, 0);
  const left = Math.min(positiveLeft, totalMilliseconds);
  const fillPercent = isOvertime || totalMilliseconds === 0 ? 0 : (left / totalMilliseconds) * 100;

  if (pausedAt !== null) {
    return { text: 'Paused', label: 'paused', fillPercent };
  }

  if (isOvertime) {
    const text = toOvertimeText(-leftMilliseconds);
    return { text, label: toOvertimeLabel(-leftMilliseconds), fillPercent };
  }

  const label = toTimeLeftLabel(leftMilliseconds);
  return { text: toCountdownText(leftMilliseconds), label, fillPercent };
}

const useStyles = themedStyles(colors => ({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + spacing.xxs,
    paddingVertical: spacing.xs + spacing.xxs,
    paddingLeft: spacing.xs + spacing.xxs,
    paddingRight: spacing.md + spacing.xxs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    boxShadow: colors.cardShadow,
  },
  iconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    width: ICON_CIRCLE_SIZE,
    height: ICON_CIRCLE_SIZE,
    overflow: 'hidden',
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  fill: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.highlight,
  },
  texts: { flex: 1, minWidth: 0, gap: spacing.xxs },
  stepTitle: {
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
  },
  place: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.caption,
  },
  time: {
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.button,
    fontVariant: ['tabular-nums'],
  },
}));
