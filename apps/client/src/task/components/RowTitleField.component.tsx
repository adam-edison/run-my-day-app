import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useEnterIgnored } from '../../form/hooks/use-enter-ignored.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import { rowTitleLineHeight, rowTitlePadding, type RowTitleFieldProps } from '../step.domain';

export function RowTitleField({
  label,
  placeholder,
  value,
  canEdit,
  isReadOnly = false,
  onChange,
}: RowTitleFieldProps) {
  const ignoreEnter = useEnterIgnored();
  const styles = useStyles();
  const colors = useThemeColors();

  if (isReadOnly) {
    return (
      <Text aria-label={label} style={[styles.title, styles.box]}>
        {value}
      </Text>
    );
  }

  return (
    <View style={styles.box}>
      <Text aria-hidden style={[styles.title, styles.sizer]}>
        {value === '' ? ' ' : value}
      </Text>
      <TextInput
        aria-label={label}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        value={value}
        editable={canEdit}
        focusable={canEdit}
        multiline
        submitBehavior="submit"
        style={[styles.title, StyleSheet.absoluteFill]}
        onChangeText={onChange}
        onKeyPress={ignoreEnter}
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  box: { flex: 1, minWidth: 0 },
  title: {
    margin: 0,
    paddingHorizontal: 0,
    paddingVertical: rowTitlePadding,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    lineHeight: rowTitleLineHeight,
  },
  sizer: { opacity: 0 },
}));
