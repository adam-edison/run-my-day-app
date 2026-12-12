import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { useEnterIgnored } from '../../form/hooks/use-enter-ignored.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskEditorFormProps } from '../task.domain';
import { DueFields } from './DueFields.component';
import { StepList } from './StepList.component';

export function TaskEditorForm({
  title,
  titleError,
  saveStatusText,
  errorMessage,
  canEdit,
  onChangeTitle,
  due,
  dueDateError,
  dueTimeError,
  onChangeDue,
  steps,
  stepsError,
  stepMode,
  selectedKeys,
  stepActions,
}: TaskEditorFormProps) {
  const ignoreEnter = useEnterIgnored();
  return (
    <View style={styles.form}>
      <ThemedText variant="muted" aria-live="polite">
        {saveStatusText}
      </ThemedText>
      <FormField
        label="Title"
        value={title}
        errorMessage={titleError}
        onChangeText={onChangeTitle}
        editable={canEdit}
        onKeyPress={ignoreEnter}
      />
      <DueFields
        due={due}
        dueDateError={dueDateError}
        dueTimeError={dueTimeError}
        canEdit={canEdit}
        onChangeDue={onChangeDue}
      />
      <StepList
        steps={steps}
        stepsError={stepsError}
        canEdit={canEdit}
        stepMode={stepMode}
        selectedKeys={selectedKeys}
        stepActions={stepActions}
      />
      <FormErrorMessage message={errorMessage} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
