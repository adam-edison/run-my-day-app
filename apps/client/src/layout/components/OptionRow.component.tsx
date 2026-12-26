import { StyleSheet } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { OptionRowProps } from '../layout.domain';
import { OptionLine } from './OptionLine.component';

export function OptionRow({ label, info = '', isTall = false, children }: OptionRowProps) {
  return (
    <OptionLine isTall={isTall}>
      {label !== '' && <ThemedText style={styles.label}>{label}</ThemedText>}
      <ThemedText variant="muted" numberOfLines={1} style={styles.info}>
        {info}
      </ThemedText>
      {children}
    </OptionLine>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fontFamily.medium, fontSize: fontSize.button },
  info: { flex: 1, minWidth: 0, fontSize: fontSize.caption },
});
