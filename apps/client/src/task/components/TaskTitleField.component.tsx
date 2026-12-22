import { useRef } from 'react';
import { StyleSheet, Text, TextInput, type TextInputInstance, View } from 'react-native';

import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { TaskTitleFieldProps } from '../task.domain';

export function TaskTitleField({ title, errorId, canEdit, onChangeTitle }: TaskTitleFieldProps) {
  const styles = useStyles();
  const inputRef = useRef<TextInputInstance>(null);
  const enterProps = useEnterKey(() => inputRef.current?.blur());
  const errorProps = errorId === null ? {} : { 'aria-invalid': true, 'aria-describedby': errorId };

  return (
    <View>
      <Text aria-hidden style={[styles.title, styles.sizer]}>
        {`${title} `}
      </Text>
      <TextInput
        ref={inputRef}
        {...errorProps}
        {...enterProps}
        aria-label="Title"
        aria-required
        multiline
        value={title}
        editable={canEdit}
        focusable={canEdit}
        style={[styles.title, StyleSheet.absoluteFill]}
        onChangeText={text => {
          const oneLine = text.replace(/\s*\n\s*/g, ' ');
          onChangeTitle(oneLine);
        }}
      />
    </View>
  );
}

const useStyles = themedStyles((colors, sizes) => ({
  title: {
    padding: 0,
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: sizes.pageTitle,
    lineHeight: sizes.pageTitle * 1.25,
    letterSpacing: -0.5,
    overflow: 'hidden',
  },
  sizer: { opacity: 0 },
}));
