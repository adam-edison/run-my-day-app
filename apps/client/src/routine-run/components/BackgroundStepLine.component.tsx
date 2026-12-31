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
import type { BackgroundStepButtonProps, BackgroundStepLineProps } from '../routine-run.domain';
import { WaitingSheet } from './WaitingSheet.component';

export function BackgroundStepLine({ shownStep, steps, now, send }: BackgroundStepLineProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {shownStep !== undefined && (
        <BackgroundStepButton step={shownStep} now={now} onPress={() => setIsOpen(true)} />
      )}
      <WaitingSheet
        steps={steps}
        now={now}
        isOpen={isOpen}
        send={send}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}

function BackgroundStepButton({ step, now, onPress }: BackgroundStepButtonProps) {
  const styles = useStyles();
  const { stepTitle } = step;
  const leftMilliseconds = toBackgroundTimeLeft(step, now);

  return (
    <Pressable
      role="button"
      aria-label={`Background, ${stepTitle}, ${toMinutesLeftText(leftMilliseconds)}`}
      aria-haspopup="dialog"
      style={styles.row}
      onPress={onPress}
    >
      <ThemedText variant="muted" style={styles.background}>
        Background
      </ThemedText>
      <ThemedText numberOfLines={1} style={styles.name}>
        {stepTitle}
      </ThemedText>
      <ThemedText style={styles.time}>{toCountdownText(leftMilliseconds)}</ThemedText>
    </Pressable>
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
