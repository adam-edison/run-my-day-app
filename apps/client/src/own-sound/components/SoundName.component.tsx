import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { SoundNameProps } from '../own-sound-page.domain';

export function SoundName({ name, note, isMissing }: SoundNameProps) {
  const styles = useStyles();

  return (
    <View style={styles.texts}>
      <ThemedText numberOfLines={1} style={styles.name}>
        {name}
        {note !== undefined && (
          <ThemedText variant="muted" style={styles.note}>
            {'  '}
            {note}
          </ThemedText>
        )}
      </ThemedText>
      {isMissing && (
        <ThemedText variant="muted" style={styles.missing}>
          Not on this device
        </ThemedText>
      )}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  texts: { flex: 1, minWidth: 0 },
  name: { fontFamily: fontFamily.semibold, lineHeight: 20 },
  note: { fontFamily: fontFamily.regular },
  missing: { fontSize: 13.5, lineHeight: 18 },
}));
