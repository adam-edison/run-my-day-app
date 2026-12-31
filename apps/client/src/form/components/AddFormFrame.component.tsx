import { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import { useFocusAfterSave } from '../hooks/use-focus-after-save.hook';
import type { AddedMessageProps, AddFormFrameProps } from '../quick-add.domain';
import { AddedMessage } from './AddedMessage.component';
import { AddFormTitle } from './AddFormTitle.component';

export function AddFormFrame({
  addLabel,
  isShown,
  title,
  isSaving = false,
  addedName,
  canAddWithoutTitle = false,
  footer,
  onAdd,
  onEnter = onAdd,
  onAddAndOpen,
  children,
  ...titleProps
}: AddFormFrameProps) {
  const styles = useStyles();
  const canAdd = !isSaving && (canAddWithoutTitle || title.trim() !== '');
  const fieldRef = useFocusAfterSave(isSaving);

  useEffect(() => {
    if (isShown) {
      fieldRef.current?.focus();
    }
  }, [isShown, fieldRef]);

  return (
    <View style={styles.form}>
      <AddFormTitle
        {...titleProps}
        ref={fieldRef}
        title={title}
        isSaving={isSaving}
        onSubmit={onEnter}
      />
      {children !== undefined && (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={styles.values}
          contentContainerStyle={styles.valueLines}
        >
          {children}
        </ScrollView>
      )}
      <View style={styles.messages}>{footer}</View>
      <AddedMessage name={addedName} look={toAddedLook(children)} />
      <View style={styles.actions}>
        {onAddAndOpen !== undefined && (
          <Pressable
            role="button"
            disabled={!canAdd}
            style={[styles.open, !canAdd && styles.disabled]}
            onPress={onAddAndOpen}
          >
            <Text style={styles.openText}>Add and open</Text>
          </Pressable>
        )}
        <Pressable
          role="button"
          aria-label={addLabel}
          disabled={!canAdd}
          style={[styles.add, !canAdd && styles.disabled]}
          onPress={() => {
            onAdd();
            fieldRef.current?.focus();
          }}
        >
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      </View>
    </View>
  );
}

function toAddedLook(values: AddFormFrameProps['children']): AddedMessageProps['look'] {
  return values === undefined ? 'belowTitle' : 'belowValues';
}

const useStyles = themedStyles(colors => ({
  form: { flexShrink: 1, minHeight: 0 },
  values: { flexGrow: 0, flexShrink: 1 },
  valueLines: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  messages: { gap: 5, paddingHorizontal: 16 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: -1,
    paddingTop: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  open: { justifyContent: 'center', height: 38, paddingHorizontal: 10 },
  openText: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: 14 },
  add: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    paddingHorizontal: 20,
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
