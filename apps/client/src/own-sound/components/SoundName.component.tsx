import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { SoundNameProps } from '../own-sound-page.domain';

export function SoundName({ name, note, isMissing }: SoundNameProps) {
  const styles = useStyles();

  return (
    <View style={styles.texts}>
      <View style={styles.line}>
        <ThemedText numberOfLines={1} style={styles.name}>
          {name}
        </ThemedText>
        {note !== undefined && (
          <ThemedText variant="muted" numberOfLines={1} style={styles.note}>
            {note}
          </ThemedText>
        )}
      </View>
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
  line: { flexDirection: 'row', gap: 6 },
  name: { flexShrink: 1, fontFamily: fontFamily.semibold, lineHeight: 20 },
  note: { flex: 1, minWidth: 0, lineHeight: 20 },
  missing: { fontSize: 13.5, lineHeight: 18 },
}));
