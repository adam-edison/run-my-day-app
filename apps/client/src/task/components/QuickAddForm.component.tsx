import Pencil from 'lucide-react-native/icons/pencil';
import X from 'lucide-react-native/icons/x';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { IconButton } from '../../form/components/IconButton.component';
import { SaveStatus } from '../../form/components/SaveStatus.component';
import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { useFocusAfterSave } from '../../form/hooks/use-focus-after-save.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { QuickAddFormProps } from '../quick-add.domain';
import { DueChips } from './DueChips.component';
import { NewTaskStatusChip } from './NewTaskStatusChip.component';
import { PriorityChip } from './PriorityChip.component';

export function QuickAddForm({
  isShown,
  draft,
  titleError,
  dueError,
  saveError,
  isSaving,
  calendarSettings,
  onChangeTitle,
  onChangeStatus,
  onChangePriority,
  onChangeDue,
  onClear,
  onAdd,
  onAddAndOpen,
}: QuickAddFormProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const canChoose = !isSaving;
  const canAdd = canChoose && draft.title.trim() !== '';
  const enterProps = useEnterKey(() => {
    if (canChoose) {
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
    <View role="form" aria-label="Add a task" style={styles.form}>
      <FormField
        ref={fieldRef}
        label="Task title"
        isLabelShown={false}
        placeholder="Name a task"
        value={draft.title}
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
        editable={canChoose}
        autoFocus
        aria-busy={isSaving}
        {...enterProps}
      />
      <View style={styles.choices}>
        <DueChips
          due={draft.due}
          repeat={draft.repeat}
          canChoose={canChoose}
          calendarSettings={calendarSettings}
          onChangeDue={onChangeDue}
        />
        <NewTaskStatusChip
          status={draft.status}
          canChoose={canChoose}
          onChangeStatus={onChangeStatus}
        />
        <PriorityChip
          priority={draft.priority}
          canChoose={canChoose}
          onChangePriority={onChangePriority}
        />
        <View style={styles.actions}>
          <Pressable
            role="button"
            aria-label="Add and open the editor"
            disabled={!canAdd}
            style={[styles.open, !canAdd && styles.disabled]}
            onPress={onAddAndOpen}
          >
            <Pencil size={17} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
          </Pressable>
          <Pressable
            role="button"
            aria-label="Add task"
            disabled={!canAdd}
            style={[styles.add, !canAdd && styles.disabled]}
            onPress={onAdd}
          >
            <Text style={styles.addText}>Add</Text>
          </Pressable>
        </View>
      </View>
      <FormErrorMessage message={dueError} />
      <SaveStatus
        isSaving={isSaving}
        savingMessage="Adding task…"
        saveError={saveError}
        unconfirmedSave={null}
      />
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
