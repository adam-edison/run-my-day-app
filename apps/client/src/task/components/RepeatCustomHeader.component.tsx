import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { type ComponentRef, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { RepeatCustomHeaderProps } from '../repeat.domain';

export function RepeatCustomHeader({ onBack }: RepeatCustomHeaderProps) {
  const backRef = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    backRef.current?.focus();
  }, []);

  return (
    <View style={styles.header}>
      <IconButton ref={backRef} label="Back to the date dialog" icon={ArrowLeft} onPress={onBack} />
      <ThemedText variant="label">Custom repeat</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
