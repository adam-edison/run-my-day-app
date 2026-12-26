import { mediaButtonNames } from '@run-my-day/core/media-buttons';
import { View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize } from '../../theme/theme.domain';
import { useMediaButtonsScreen } from '../hooks/use-media-buttons-screen.hook';
import { MediaButtonField } from './MediaButtonField.component';

export function MediaButtonsScreen() {
  const styles = useStyles();
  const { state, retryLoad, choose } = useMediaButtonsScreen();
  const { phase, buttons, hasSaveFailed } = state;
  useScreenTitleNote({ text: 'Settings', place: 'above' });

  if (phase === 'loading') {
    return <PageMessage kind="loading" message="Loading your settings…" />;
  }

  if (phase === 'loadFailed') {
    return (
      <PageMessage kind="failed" message="Your settings could not be loaded." onRetry={retryLoad} />
    );
  }

  return (
    <View style={styles.page}>
      <View role="list" aria-label="Media buttons">
        {mediaButtonNames.map(button => (
          <MediaButtonField
            key={button}
            button={button}
            action={buttons[button]}
            isDisabled={phase === 'saving'}
            onChoose={choose}
          />
        ))}
      </View>
      <View style={styles.notes}>
        <FormErrorMessage
          message={hasSaveFailed ? 'Your choice was not saved. Choose it again.' : null}
        />
        <ThemedText variant="muted" style={styles.help}>
          These are the buttons on your earbuds, the lock screen, and the notification. They work
          while a routine runs.
        </ThemedText>
      </View>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  page: { marginHorizontal: -cardPadding },
  notes: { gap: 10, paddingHorizontal: cardPadding, paddingVertical: 14 },
  help: { fontSize: fontSize.label, lineHeight: 20 },
}));
