import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { IconButton } from '../../form/components/IconButton.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, spacing } from '../../theme/theme.domain';
import { useRunPage } from '../hooks/use-routine-run.hook';
import type { RunOverProps } from '../routine-run.domain';
import { RunNotice } from './RunNotice.component';

export function RunOver({ page, onLeave }: RunOverProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { state, send } = useRunPage();
  const { title, message, hint, icon: Icon } = page;
  useScreenTitle(title);
  useScreenTitleNote({ text: 'Plan › Routines', place: 'above' });
  useScreenHeaderActions({
    start: <IconButton label="Back" icon={ArrowLeft} isInBar onPress={onLeave} />,
    end: null,
  });

  return (
    <View>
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
          <Button title="Back to routines" variant="primary" onPress={onLeave} />
        </View>
      </View>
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
