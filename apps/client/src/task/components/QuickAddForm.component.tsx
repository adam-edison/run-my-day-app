import Plus from 'lucide-react-native/icons/plus';
import Send from 'lucide-react-native/icons/send';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import { useFocusAfterSave } from '../hooks/use-focus-after-save.hook';
import { QuickAddCompactContext } from '../quick-add.context';
import { QUICK_ADD_COMPACT_WIDTH, type QuickAddFormProps } from '../quick-add.domain';
import { DueChips } from './DueChips.component';
import { NewTaskStatusChip } from './NewTaskStatusChip.component';
import { PriorityChip } from './PriorityChip.component';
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
  onChangePriority,
  onChangeDue,
  onAddTask,
  closeLabel,
  onClose,
}: QuickAddFormProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const hasTitle = draft.title.trim() !== '';
  const canSubmit = canAddTask && hasTitle;
  const titleRef = useFocusAfterSave(isSaving);
  const [areMoreShown, setMoreShown] = useState(false);
  const [boxWidth, setBoxWidth] = useState(0);
  const isPhone = useScreenSizeName() === 'phone';
  const isCompact = boxWidth === 0 ? isPhone : boxWidth < QUICK_ADD_COMPACT_WIDTH;
  const isMoreShown = areMoreShown || draft.priority !== 'none';

  return (
    <View role="form" aria-label="Add a task" style={styles.form}>
      <View style={styles.box} onLayout={event => setBoxWidth(event.nativeEvent.layout.width)}>
        <QuickAddCompactContext value={isCompact}>
          <FormField
            ref={titleRef}
            label="Task title"
            isLabelShown={false}
            placeholder="Type here to create a task"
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
              label="More properties"
              leading={
                <Plus
                  size={16}
                  color={colors.mutedForeground}
                  strokeWidth={iconStrokeWidth}
                  aria-hidden
                />
              }
              isChosen={isMoreShown}
              isExpanded={isMoreShown}
              canChoose={canAddTask}
              onPress={() => setMoreShown(isShown => !isShown)}
            />
            <NewTaskStatusChip
              status={draft.status}
              canChoose={canAddTask}
              onChangeStatus={onChangeStatus}
            />
            <DueChips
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
              style={[styles.add, !canSubmit && styles.disabled]}
              onPress={onAddTask}
            >
              <Send
                size={17}
                color={colors.primaryForeground}
                strokeWidth={iconStrokeWidth}
                aria-hidden
              />
            </Pressable>
          </View>
          {isMoreShown && (
            <View style={styles.chips}>
              <PriorityChip
                priority={draft.priority}
                canChoose={canAddTask}
                onChangePriority={onChangePriority}
              />
            </View>
          )}
        </QuickAddCompactContext>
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

const useStyles = themedStyles((colors, sizes) => ({
  form: { gap: spacing.md },
  box: {
    gap: spacing.sm,
    padding: sizes.quickAddPadding,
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
  chips: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  spacer: { flexGrow: 1, flexShrink: 0, minWidth: 0 },
  add: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  disabled: { opacity: 0.45 },
}));
