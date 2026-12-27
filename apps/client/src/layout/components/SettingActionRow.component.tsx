import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { SettingActionRowProps } from '../setting-row.domain';
import { OptionLine } from './OptionLine.component';

export function SettingActionRow({
  title,
  isStrong = false,
  isDisabled,
  onPress,
}: SettingActionRowProps) {
  return (
    <Pressable
      role="button"
      disabled={isDisabled}
      style={isDisabled && styles.disabled}
      onPress={onPress}
    >
      <OptionLine>
        <ThemedText style={[styles.title, isStrong && styles.strongTitle]}>{title}</ThemedText>
      </OptionLine>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  disabled: { opacity: 0.42 },
  title: { fontFamily: fontFamily.medium, fontSize: fontSize.label },
  strongTitle: { fontFamily: fontFamily.semibold },
});
