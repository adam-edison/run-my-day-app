import X from 'lucide-react-native/icons/x';
import { useId, useState } from 'react';
import { TextInput, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import { describeField } from '../field-description.helpers';
import { useEnterKey } from '../hooks/use-enter-key.hook';
import type { AddFormTitleProps } from '../quick-add.domain';
import { FormErrorMessage } from './FormErrorMessage.component';
import { IconButton } from './IconButton.component';

export function AddFormTitle({
  ref,
  fieldLabel,
  placeholder,
  title,
  titleError = null,
  isSaving,
  onChangeTitle,
  onClear,
  onSubmit,
}: AddFormTitleProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const errorId = useId();
  const [isFocused, setIsFocused] = useState(false);
  const description = describeField({
    hint: undefined,
    errorMessage: titleError,
    id: errorId,
    isRequired: true,
  });
  const enterProps = useEnterKey(() => {
    if (!isSaving) {
      onSubmit();
    }
  });

  return (
    <>
      <View style={[styles.line, isFocused && styles.focusedLine]}>
        <TextInput
          ref={ref}
          aria-label={fieldLabel}
          aria-busy={isSaving}
          {...description}
          {...enterProps}
          autoFocus
          editable={!isSaving}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          value={title}
          style={[styles.title, hiddenOutline]}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChangeText={onChangeTitle}
        />
        {!isSaving && (
          <IconButton
            label="Clear"
            icon={X}
            onPress={() => {
              onClear();
              ref.current?.focus();
            }}
          />
        )}
      </View>
      {titleError !== null && (
        <View style={styles.error}>
          <FormErrorMessage message={titleError} nativeID={errorId} />
        </View>
      )}
    </>
  );
}

const hiddenOutline = { outlineWidth: 0 };

const useStyles = themedStyles(colors => ({
  line: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    paddingLeft: 16,
    paddingRight: 4,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  focusedLine: { borderColor: colors.focus },
  title: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: 19,
  },
  error: { paddingTop: 8, paddingHorizontal: 16 },
}));
