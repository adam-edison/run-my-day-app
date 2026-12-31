import { View } from 'react-native';

import { WordButton } from '../../form/components/WordButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, spacing } from '../../theme/theme.domain';
import { toVoiceProblem, toVoiceText } from '../announcement.messages';
import { useSpeechPreparation } from '../hooks/use-speech-preparation.hook';

export function VoiceRow() {
  const styles = useStyles();
  const { state, tryAgain } = useSpeechPreparation();
  const { voice, textCount, isPrepared } = state;
  const problem = toVoiceProblem(voice);
  const isVoiceReady = voice === 'ready';
  const isNothingLeft = isVoiceReady && (isPrepared || textCount === 0);

  if (voice === 'checking' || isNothingLeft) {
    return null;
  }

  return (
    <View role="status" style={styles.row}>
      <ThemedText variant="muted" style={styles.label}>
        {isVoiceReady ? 'Announcements' : 'Voice'}
      </ThemedText>
      <ThemedText numberOfLines={1} style={styles.value}>
        {toVoiceText(state)}
      </ThemedText>
      {problem !== null && (
        <WordButton text="Try again" label={problem.retryLabel} isStrong onPress={tryAgain} />
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 54,
    marginTop: 'auto',
    paddingLeft: 20,
    paddingRight: 6,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  label: { fontFamily: fontFamily.medium, fontSize: 15.5 },
  value: { flex: 1, minWidth: 0, fontFamily: fontFamily.medium, fontSize: 15.5 },
}));
