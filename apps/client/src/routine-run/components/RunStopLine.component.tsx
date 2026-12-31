import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { RunStopLineProps } from '../routine-run.domain';

export function RunStopLine({ note }: RunStopLineProps) {
  const styles = useStyles();
  const { blockName, stopText, needText } = note;

  return (
    <View role="group" aria-label={`${blockName} ${stopText} ${needText}`} style={styles.line}>
      <View style={styles.stop}>
        <ThemedText numberOfLines={1} style={[styles.text, styles.stopText, styles.name]}>
          {blockName}
        </ThemedText>
        <ThemedText style={[styles.text, styles.stopText]}>{stopText}</ThemedText>
      </View>
      <ThemedText variant="muted" style={styles.text}>
        {needText}
      </ThemedText>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  line: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 4 },
  stop: { flexDirection: 'row', gap: 4, maxWidth: '100%' },
  text: { fontSize: 16, lineHeight: 20 },
  stopText: { fontFamily: fontFamily.semibold, flexShrink: 0 },
  name: { flexShrink: 1, minWidth: 0 },
}));
