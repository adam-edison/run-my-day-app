import { toFittingLimit } from '@run-my-day/core/task-view';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, rowMinHeight } from '../../theme/theme.domain';
import type { TooLongStepsProps } from '../task.domain';
import { toRaiseLimitText, TOO_LONG_TITLE } from '../limit-parts.messages';
import { listShownTooLong, moreRowHeight } from '../too-long-steps.helpers';
import { TooLongRow } from './TooLongRow.component';

export function TooLongSteps(props: TooLongStepsProps) {
  const { steps, onShowAll, onRaiseLimit } = props;
  const styles = useStyles();
  const colors = useThemeColors();

  if (steps.length === 0) {
    return null;
  }

  const shown = listShownTooLong(props);
  const moreCount = steps.length - shown.length;
  const fittingLimit = toFittingLimit(steps);

  return (
    <>
      <View style={styles.header}>
        <ThemedText role="heading" aria-level={2} style={styles.title}>
          {TOO_LONG_TITLE}
        </ThemedText>
        <Button
          title={toRaiseLimitText(fittingLimit)}
          size="small"
          onPress={() => onRaiseLimit(fittingLimit)}
        />
      </View>
      <View role="list" aria-label={TOO_LONG_TITLE}>
        {shown.map((step, index) => (
          <TooLongRow key={step.stepId} step={step} isStriped={index % 2 === 1} />
        ))}
      </View>
      {moreCount > 0 && (
        <Pressable role="button" style={styles.more} onPress={onShowAll}>
          <ChevronDown size={17} color={colors.focus} strokeWidth={iconStrokeWidth} aria-hidden />
          <ThemedText style={styles.moreText}>{`${moreCount} more`}</ThemedText>
        </Pressable>
      )}
    </>
  );
}

const useStyles = themedStyles(colors => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: rowMinHeight,
    paddingLeft: cardPadding,
    paddingRight: 11,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  title: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold, fontSize: 14 },
  more: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: moreRowHeight,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  moreText: { fontFamily: fontFamily.semibold, fontSize: 14 },
}));
