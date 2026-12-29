import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, spacing } from '../../theme/theme.domain';
import type { LabelNameProps } from '../label.domain';
import { LabelIcon } from './LabelIcon.component';

export function LabelName({
  label: { kind, name, color },
  size = 16,
  isOneLine = false,
  isStrong = false,
  children,
}: LabelNameProps) {
  const styles = useStyles();

  return (
    <View style={styles.name}>
      <View style={styles.icon}>
        <LabelIcon kind={kind} color={color} size={size} />
      </View>
      <ThemedText
        numberOfLines={isOneLine ? 1 : undefined}
        style={[styles.text, isStrong && styles.strongText]}
      >
        {name}
        {children}
      </ThemedText>
    </View>
  );
}

const lineHeight = 21;

const useStyles = themedStyles(() => ({
  name: { flexShrink: 1, minWidth: 0, flexDirection: 'row', gap: spacing.sm },
  icon: { flexShrink: 0, height: lineHeight, justifyContent: 'center' },
  text: { flexShrink: 1, minWidth: 0, fontSize: 14.5, lineHeight },
  strongText: { fontFamily: fontFamily.semibold },
}));
