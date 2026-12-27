import { StyleSheet } from 'react-native';

import { OptionLine } from '../../layout/components/OptionLine.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontSize } from '../../theme/theme.domain';
import type { CalendarLineProps } from '../calendar.domain';

export function CalendarLine({ text }: CalendarLineProps) {
  return (
    <OptionLine>
      <ThemedText variant="muted" style={styles.text}>
        {text}
      </ThemedText>
    </OptionLine>
  );
}

const styles = StyleSheet.create({
  text: { flex: 1, minWidth: 0, paddingVertical: 9, fontSize: fontSize.label, lineHeight: 20 },
});
