import { toBackgroundTimeLeft, toMinutesLeftText } from '@run-my-day/core/routine-run';
import Check from 'lucide-react-native/icons/check';
import SkipForward from 'lucide-react-native/icons/skip-forward';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { WaitingSheetRowProps } from '../routine-run.domain';
import { AddTimeButton } from './AddTimeButton.component';

export function WaitingSheetRow({ step, now, send }: WaitingSheetRowProps) {
  const styles = useStyles();
  const { id, stepIndex, stepTitle } = step;
  const leftMilliseconds = toBackgroundTimeLeft(step, now);

  return (
    <View role="listitem" style={styles.row}>
      <View style={styles.texts}>
        <ThemedText numberOfLines={2} style={styles.name}>
          {stepTitle}
        </ThemedText>
        <ThemedText variant="muted" style={styles.time}>
          {toMinutesLeftText(leftMilliseconds)}
        </ThemedText>
      </View>
      <View style={styles.controls}>
        <View style={styles.action}>
          <Button
            title="Done"
            icon={Check}
            aria-label={`Mark ${stepTitle} done`}
            onPress={() => send({ type: 'backgroundDone', id, stepIndex })}
          />
        </View>
        <View style={styles.action}>
          <Button
            title="Skip"
            icon={SkipForward}
            aria-label={`Skip ${stepTitle}`}
            onPress={() => send({ type: 'backgroundSkipped', id, stepIndex })}
          />
        </View>
        <View style={styles.addTime}>
          <AddTimeButton
            stepTitle={stepTitle}
            onExtend={addedSeconds => send({ type: 'backgroundExtended', id, addedSeconds })}
          />
        </View>
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    gap: 9,
    paddingTop: 11,
    paddingBottom: 12,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  texts: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  name: { flex: 1, minWidth: 0, fontFamily: fontFamily.medium, lineHeight: 20 },
  time: { fontSize: fontSize.caption, lineHeight: 18, fontVariant: ['tabular-nums'] },
  controls: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
  addTime: { flex: 1.45 },
}));
