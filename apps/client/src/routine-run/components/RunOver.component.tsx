import { listUnfinishedSteps, type RunSource } from '@run-my-day/core/routine-run';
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
import { UnfinishedSteps } from './UnfinishedSteps.component';

export function RunOver({ page }: RunOverProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { state, send } = useRunPage();
  const { source, title, message, hint, icon: Icon } = page;
  const { place, backTitle } = toStartPage(source.type);
  const leaveRun = useRunLeave(source);
  useScreenTitle(title);
  useScreenTitleNote({ text: place, place: 'above' });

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
          <Button title={backTitle} variant="primary" onPress={leaveRun} />
        </View>
      </View>
      <UnfinishedSteps steps={listUnfinishedSteps(state)} />
    </View>
  );
}

function toStartPage(sourceType: RunSource['type']) {
  if (sourceType === 'routine') {
    return { place: 'Plan › Routines', backTitle: 'Back to routines' };
  }

  return sourceType === 'block'
    ? { place: 'Plan › Blocks', backTitle: 'Back to blocks' }
    : { place: 'Plan › Tasks', backTitle: 'Back to the task' };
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
