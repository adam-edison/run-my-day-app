import Pencil from 'lucide-react-native/icons/pencil';
import X from 'lucide-react-native/icons/x';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';

import { FormField } from './FormField.component';
import { IconButton } from './IconButton.component';
import { useEnterKey } from '../hooks/use-enter-key.hook';
import { useFocusAfterSave } from '../hooks/use-focus-after-save.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { AddFormFrameProps } from '../quick-add.domain';

export function AddFormFrame({
  fieldLabel,
  placeholder,
  addLabel,
  isShown,
  title,
  titleError = null,
  isSaving = false,
  canAddWithoutTitle = false,
  footer,
  onChangeTitle,
  onClear,
  onAdd,
  onAddAndOpen,
  children,
}: AddFormFrameProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const canAdd = !isSaving && (canAddWithoutTitle || title.trim() !== '');
  const enterProps = useEnterKey(() => {
    if (!isSaving) {
      onAdd();
    }
  });
  const fieldRef = useFocusAfterSave(isSaving);

  useEffect(() => {
    if (isShown) {
      fieldRef.current?.focus();
    }
  }, [isShown, fieldRef]);

  return (
    <View style={styles.form}>
      <FormField
        ref={fieldRef}
        label={fieldLabel}
        isLabelShown={false}
        placeholder={placeholder}
        value={title}
        errorMessage={titleError}
        valueStyle={styles.title}
        trailing={
          isSaving ? undefined : (
            <IconButton
              label="Clear"
              icon={X}
              onPress={() => {
                onClear();
                fieldRef.current?.focus();
              }}
            />
          )
        }
        onChangeText={onChangeTitle}
        editable={!isSaving}
        autoFocus
        aria-busy={isSaving}
        {...enterProps}
      />
      <View style={styles.choices}>
        {children}
        <View style={styles.actions}>
          {onAddAndOpen !== undefined && (
            <Pressable
              role="button"
              aria-label="Add and open the editor"
              disabled={!canAdd}
              style={[styles.open, !canAdd && styles.disabled]}
              onPress={onAddAndOpen}
            >
              <Pencil
                size={17}
                color={colors.foreground}
                strokeWidth={iconStrokeWidth}
                aria-hidden
              />
            </Pressable>
          )}
          <Pressable
            role="button"
            aria-label={addLabel}
            disabled={!canAdd}
            style={[styles.add, !canAdd && styles.disabled]}
            onPress={onAdd}
          >
            <Text style={styles.addText}>Add</Text>
          </Pressable>
        </View>
      </View>
      {footer}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  form: { gap: 10 },
  title: { height: 46, fontSize: 16 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  actions: { flexDirection: 'row', gap: 6, marginLeft: 'auto' },
  open: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 42,
    height: 38,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
  },
  add: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    paddingHorizontal: 14,
    borderRadius: radius.base,
    backgroundColor: colors.primary,
  },
  addText: {
    color: colors.primaryForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.button,
  },
  disabled: { opacity: 0.42 },
}));
