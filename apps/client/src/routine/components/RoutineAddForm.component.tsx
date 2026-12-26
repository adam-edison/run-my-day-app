import { StyleSheet, View } from 'react-native';

import { QuickAddActions } from '../../form/components/QuickAddActions.component';
import { QuickAddNameField } from '../../form/components/QuickAddNameField.component';
import { SaveStatus } from '../../form/components/SaveStatus.component';
import type { RoutineAddFormProps } from '../routine.domain';

export function RoutineAddForm({
  isShown,
  name,
  nameError,
  saveError,
  isSaving,
  onChangeName,
  onClear,
  onAdd,
  onAddAndOpen,
}: RoutineAddFormProps) {
  return (
    <View style={styles.form}>
      <QuickAddNameField
        isShown={isShown}
        label="Routine name"
        placeholder="Name a routine"
        value={name}
        errorMessage={nameError}
        isSaving={isSaving}
        onChangeText={onChangeName}
        onClear={onClear}
        onAdd={onAdd}
      />
      <QuickAddActions
        addLabel="Add routine"
        canAdd={!isSaving && name.trim() !== ''}
        onAdd={onAdd}
        onAddAndOpen={onAddAndOpen}
      />
      <SaveStatus
        isSaving={isSaving}
        savingMessage="Adding routine…"
        saveError={saveError}
        unconfirmedSave={null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 10 },
});
