import ArrowUp from 'lucide-react-native/icons/arrow-up';
import Plus from 'lucide-react-native/icons/plus';
import X from 'lucide-react-native/icons/x';
import { Pressable, Text, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import { useFocusAfterSave } from '../hooks/use-focus-after-save.hook';
import type { QuickAddFormProps } from '../quick-add.domain';
import { DueChip } from './DueChip.component';
import { NewTaskStatusChip } from './NewTaskStatusChip.component';
import { QuickAddChip } from './QuickAddChip.component';

export function QuickAddForm({
  draft,
  titleError,
  dueError,
  saveError,
  canAddTask,
  isSaving,
  unconfirmedSave,
  calendarSettings,
  autoFocus = false,
  onChangeTitle,
  onChangeStatus,
  onChangeDue,
  onAddTask,
  onOpenDetails,
  closeLabel,
  onClose,
}: QuickAddFormProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const isPhone = useScreenSizeName() === 'phone';
  const hasTitle = draft.title.trim() !== '';
  const canSubmit = canAddTask && hasTitle;
  const titleRef = useFocusAfterSave(isSaving);

  return (
    <View role="form" aria-label="Add a task" style={styles.form}>
      <View style={styles.box}>
        <FormField
          ref={titleRef}
          label="Task title"
          isLabelShown={false}
          placeholder="Confirm catering by Fri at noon"
          value={draft.title}
          errorMessage={titleError}
          valueStyle={styles.title}
          trailing={
            isSaving ? undefined : <IconButton label={closeLabel} icon={X} onPress={onClose} />
          }
          onChangeText={onChangeTitle}
          editable={canAddTask}
          autoFocus={autoFocus}
          aria-busy={isSaving}
          onSubmitEditing={onAddTask}
        />
        <View style={styles.chips}>
          <QuickAddChip
            label="Add with all details"
            leading={
              <Plus
                size={16}
                color={colors.mutedForeground}
                strokeWidth={iconStrokeWidth}
                aria-hidden
              />
            }
            canChoose={canSubmit}
            onPress={onOpenDetails}
          />
          <NewTaskStatusChip
            status={draft.status}
            canChoose={canAddTask}
            onChangeStatus={onChangeStatus}
          />
          <DueChip
            due={draft.due}
            repeat={draft.repeat}
            canChoose={canAddTask}
            calendarSettings={calendarSettings}
            onChangeDue={onChangeDue}
          />
          <View style={styles.spacer} />
          <Pressable
            role="button"
            aria-label="Add task"
            disabled={!canSubmit}
            style={[styles.add, isPhone && styles.roundAdd, !canSubmit && styles.disabled]}
            onPress={onAddTask}
          >
            {isPhone ? (
              <ArrowUp
                size={18}
                color={colors.primaryForeground}
                strokeWidth={iconStrokeWidth}
                aria-hidden
              />
            ) : (
              <Text style={styles.addText}>Add task</Text>
            )}
          </Pressable>
        </View>
        <FormErrorMessage message={dueError} />
      </View>
      {isSaving && (
        <ThemedText aria-live="polite" variant="muted">
          Adding task…
        </ThemedText>
      )}
      <FormErrorMessage message={saveError} />
      {unconfirmedSave !== null && (
        <>
          <FormErrorMessage message={unconfirmedSave.message} />
          <Button title={unconfirmedSave.actionTitle} onPress={unconfirmedSave.onAction} />
        </>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  form: { gap: spacing.md },
  box: {
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  title: {
    height: 44,
    paddingHorizontal: spacing.xs,
    borderWidth: 0,
    backgroundColor: 'transparent',
    fontFamily: fontFamily.medium,
    fontSize: fontSize.cardTitle,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs + spacing.xxs,
  },
  spacer: { flexGrow: 1, flexShrink: 0, minWidth: 0 },
  add: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 36,
    paddingHorizontal: spacing.md + spacing.xxs,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  roundAdd: { width: 36, paddingHorizontal: 0 },
  disabled: { opacity: 0.45 },
  addText: {
    color: colors.primaryForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
  },
}));
