import { useRef } from 'react';
import { StyleSheet, Text, TextInput, type TextInputInstance, View } from 'react-native';

import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { cardPadding } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { TaskTitleFieldProps } from '../task.domain';

export function TaskTitleField({
  label = 'Title',
  title,
  errorId,
  canEdit,
  onChangeTitle,
}: TaskTitleFieldProps) {
  const styles = useStyles();
  const inputRef = useRef<TextInputInstance>(null);
  const enterProps = useEnterKey(() => inputRef.current?.blur());
  const errorProps = errorId === null ? {} : { 'aria-invalid': true, 'aria-describedby': errorId };

  if (!canEdit) {
    return (
      <Text aria-label={label} style={styles.title}>
        {title}
      </Text>
    );
  }

  return (
    <View>
      <Text aria-hidden style={[styles.title, styles.sizer]}>
        {`${title} `}
      </Text>
      <TextInput
        ref={inputRef}
        {...errorProps}
        {...enterProps}
        aria-label={label}
        aria-required
        multiline
        value={title}
        style={[styles.title, StyleSheet.absoluteFill]}
        onChangeText={text => {
          const oneLine = text.replace(/\s*\n\s*/g, ' ');
          onChangeTitle(oneLine);
        }}
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  title: {
    paddingHorizontal: cardPadding,
    paddingVertical: 9,
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: 19,
    lineHeight: 24,
    overflow: 'hidden',
  },
  sizer: { opacity: 0 },
}));
