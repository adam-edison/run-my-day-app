import { useId, useRef } from 'react';
import { Platform, StyleSheet, Text, TextInput, type TextInputInstance, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { useCaretScroll } from '../../form/hooks/use-caret-scroll.hook';
import { cardPadding } from '../../layout/layout.domain';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { MarkdownInputProps } from '../notes.domain';

export function MarkdownInput({
  label,
  placeholder,
  text,
  errorMessage,
  isFocusedAtStart,
  caret,
  onReleaseCaret,
  onChange,
  onMoveCursor,
  onFocus,
  onBlur,
}: MarkdownInputProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const errorId = useId();
  const inputRef = useRef<TextInputInstance>(null);
  useCaretScroll(inputRef, caret);
  const errorProps =
    errorMessage === null ? {} : { 'aria-invalid': true, 'aria-describedby': errorId };

  return (
    <View>
      <View>
        <Text aria-hidden style={[styles.text, styles.sizer]}>
          {`${text === '' ? placeholder : text} `}
        </Text>
        <TextInput
          ref={inputRef}
          {...errorProps}
          aria-label={label}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          value={text}
          multiline
          autoFocus={isFocusedAtStart}
          selection={caret === null ? undefined : { start: caret, end: caret }}
          style={[styles.text, StyleSheet.absoluteFill]}
          onChangeText={value => {
            onReleaseCaret();
            onChange(value);
          }}
          onSelectionChange={event => onMoveCursor(event.nativeEvent.selection.end)}
          onKeyPress={event => {
            if (event.nativeEvent.key === 'Escape') {
              inputRef.current?.blur();
            }
          }}
          onFocus={onFocus}
          onBlur={() => {
            const cursor = readCursor(inputRef.current);
            onBlur(cursor);
          }}
        />
      </View>
      {errorMessage !== null && (
        <View style={styles.error}>
          <FormErrorMessage message={errorMessage} nativeID={errorId} />
        </View>
      )}
    </View>
  );
}

function readCursor(input: unknown): number | null {
  const isTextArea = Platform.OS === 'web' && input instanceof HTMLTextAreaElement;
  return isTextArea ? input.selectionEnd : null;
}

const useStyles = themedStyles(colors => ({
  text: {
    paddingHorizontal: cardPadding,
    paddingVertical: 9,
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 19,
    textAlignVertical: 'top',
  },
  sizer: { opacity: 0 },
  error: { paddingHorizontal: cardPadding, paddingBottom: 9 },
}));
