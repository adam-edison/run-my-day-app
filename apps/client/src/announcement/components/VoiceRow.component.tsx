import { View } from 'react-native';

import { WordButton } from '../../form/components/WordButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, spacing } from '../../theme/theme.domain';
import { DOWNLOAD_AGAIN_LABEL, toVoiceText } from '../announcement.messages';
import { useSpeechPreparation } from '../hooks/use-speech-preparation.hook';

export function VoiceRow() {
  const styles = useStyles();
  const { state, downloadAgain } = useSpeechPreparation();
  const { voice } = state;

  if (voice === 'ready' || voice === 'checking') {
    return null;
  }

  return (
    <View role="status" style={styles.row}>
      <ThemedText variant="muted" style={styles.label}>
        Voice
      </ThemedText>
      <ThemedText numberOfLines={1} style={styles.value}>
        {toVoiceText(state)}
      </ThemedText>
      {voice === 'failed' && (
        <WordButton
          text="Try again"
          label={DOWNLOAD_AGAIN_LABEL}
          isStrong
          onPress={downloadAgain}
        />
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
