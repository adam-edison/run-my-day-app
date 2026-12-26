import { useId } from 'react';
import { View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { cardPadding } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { StepNameFieldProps } from '../step-dialog.domain';
import { TaskTitleField } from './TaskTitleField.component';

export function StepNameField({ label, name, error, canEdit, onChangeName }: StepNameFieldProps) {
  const styles = useStyles();
  const errorId = useId();

  return (
    <View style={styles.heading}>
      <TaskTitleField
        label={label}
        title={name}
        errorId={error === null ? null : errorId}
        canEdit={canEdit}
        onChangeTitle={onChangeName}
      />
      {error !== null && (
        <View style={styles.error}>
          <FormErrorMessage message={error} nativeID={errorId} />
        </View>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  heading: { borderBottomWidth: 1, borderColor: colors.border },
  error: { paddingHorizontal: cardPadding, paddingBottom: 9 },
}));
