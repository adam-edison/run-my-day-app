import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { cardPadding } from '../../layout/layout.domain';
import { BackButton } from '../../navigation/components/BackButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, spacing } from '../../theme/theme.domain';
import { useRunPage } from '../hooks/use-routine-run.hook';
import { useRunLeave } from '../hooks/use-run-leave.hook';
import type { RunOverProps } from '../routine-run.domain';
import { RunNotice } from './RunNotice.component';
import { UnplayedSteps } from './UnplayedSteps.component';

export function RunOver({ page }: RunOverProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { state, send } = useRunPage();
  const { source, title, message, hint, icon: Icon } = page;
  const isRoutine = source.type === 'routine';
  const leaveRun = useRunLeave(source);
  useScreenTitle(title);
  useScreenTitleNote({ text: isRoutine ? 'Plan › Routines' : 'Plan › Tasks', place: 'above' });

  return (
    <View>
      <BackButton onBack={leaveRun} />
      <RunNotice notes={state.notes} onClose={() => send({ type: 'noteClosed' })} />
      <View style={styles.contents}>
        {Icon !== undefined && (
          <Icon size={40} color={colors.focus} strokeWidth={iconStrokeWidth} aria-hidden />
        )}
        <ThemedText role="heading" aria-level={2} style={styles.message}>
          {message}
        </ThemedText>
        {hint !== undefined && <ThemedText variant="muted">{hint}</ThemedText>}
        <View style={styles.button}>
          <Button
            title={isRoutine ? 'Back to routines' : 'Back to the task'}
            variant="primary"
            onPress={leaveRun}
          />
        </View>
      </View>
      <UnplayedSteps steps={state.tooLongSteps} />
    </View>
  );
}

const useStyles = themedStyles(() => ({
  contents: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 26,
    paddingHorizontal: cardPadding,
  },
  message: { fontFamily: fontFamily.semibold, fontSize: 21, lineHeight: 27, textAlign: 'center' },
  button: { alignSelf: 'stretch', marginTop: spacing.sm },
}));
