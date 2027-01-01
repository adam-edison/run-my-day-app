import { StyleSheet, View } from 'react-native';

import { OverText } from '../../block/components/OverText.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { StartLineProps } from '../one-block-plan.domain';

export function StartLine({ start, style, timeStyle }: StartLineProps) {
  const { time, workText, overMinutes } = start;

  return (
    <View style={[styles.line, style]}>
      <ThemedText variant="muted" numberOfLines={1} style={[styles.time, timeStyle]}>
        {time}
      </ThemedText>
      <View style={styles.work}>
        {overMinutes > 0 && <OverText minutes={overMinutes} />}
        <ThemedText variant="muted" numberOfLines={1} style={styles.workText}>
          {workText}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  time: { flex: 1, minWidth: 0, fontVariant: ['tabular-nums'] },
  work: { flexShrink: 0, alignItems: 'flex-end', gap: 2 },
  workText: { fontSize: 13.5, lineHeight: 18 },
});
