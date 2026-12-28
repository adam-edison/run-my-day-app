import {
  toBackgroundTimeLeft,
  toCountdownText,
  toMinutesLeftText,
} from '@run-my-day/core/routine-run';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, spacing } from '../../theme/theme.domain';
import type { BackgroundStepLineProps } from '../routine-run.domain';
import { WaitingSheet } from './WaitingSheet.component';

export function BackgroundStepLine({ shownStep, steps, now, onExtend }: BackgroundStepLineProps) {
  const styles = useStyles();
  const [isOpen, setIsOpen] = useState(false);
  const { stepTitle } = shownStep;
  const leftMilliseconds = toBackgroundTimeLeft(shownStep, now);

  return (
    <>
      <Pressable
        role="button"
        aria-label={`Background, ${stepTitle}, ${toMinutesLeftText(leftMilliseconds)}`}
        aria-haspopup="dialog"
        style={styles.row}
        onPress={() => setIsOpen(true)}
      >
        <ThemedText variant="muted" style={styles.background}>
          Background
        </ThemedText>
        <ThemedText numberOfLines={1} style={styles.name}>
          {stepTitle}
        </ThemedText>
        <ThemedText style={styles.time}>{toCountdownText(leftMilliseconds)}</ThemedText>
      </Pressable>
      <WaitingSheet
        steps={steps}
        now={now}
        isOpen={isOpen}
        onExtend={onExtend}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 54,
    paddingLeft: 20,
    paddingRight: 16,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  background: { fontFamily: fontFamily.medium, fontSize: 15.5 },
  name: { flex: 1, minWidth: 0, fontFamily: fontFamily.medium, fontSize: 15.5 },
  time: { fontFamily: fontFamily.medium, fontSize: 15.5, fontVariant: ['tabular-nums'] },
}));
