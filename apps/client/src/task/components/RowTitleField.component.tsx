import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import { rowTitleHeight, type RowTitleFieldProps } from '../step-list-row.domain';

export function RowTitleField({
  label,
  placeholder,
  value,
  canEdit,
  isStrong = false,
  isFocusedAtStart = false,
  onFocus,
  onChange,
}: RowTitleFieldProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const textStyle = [styles.title, isStrong && styles.strongTitle];

  if (!canEdit) {
    return (
      <View pointerEvents="none" style={styles.box}>
        <Text aria-label={label} numberOfLines={1} style={textStyle}>
          {value}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.box}>
      <Text aria-hidden numberOfLines={1} style={[textStyle, styles.sizer]}>
        {value === '' ? placeholder : `${value} `}
      </Text>
      <TextInput
        aria-label={label}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        value={value}
        autoFocus={isFocusedAtStart}
        submitBehavior="submit"
        style={[textStyle, StyleSheet.absoluteFill]}
        onFocus={onFocus}
        onChangeText={onChange}
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  box: { flexShrink: 1, minWidth: 48 },
  title: {
    height: rowTitleHeight,
    margin: 0,
    paddingHorizontal: 3,
    paddingVertical: 0,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.button,
    lineHeight: rowTitleHeight,
  },
  strongTitle: { fontFamily: fontFamily.semibold },
  sizer: { opacity: 0 },
}));
