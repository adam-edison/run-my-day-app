import { useId } from 'react';
import { View } from 'react-native';

import { EditorTitleField } from '../../form/components/EditorTitleField.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { cardPadding } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { RoutineTitleProps } from '../routine.domain';

export function RoutineTitle({
  name,
  nameError,
  reasons,
  canEdit,
  onChangeName,
  children,
}: RoutineTitleProps) {
  const styles = useStyles();
  const nameErrorId = useId();
  const hasReason = nameError !== null || reasons.some(reason => reason !== null);

  return (
    <View style={styles.heading}>
      <View style={styles.row}>
        <View style={styles.name}>
          <EditorTitleField
            label="Name"
            title={name}
            errorId={nameError === null ? null : nameErrorId}
            canEdit={canEdit}
            onChangeTitle={onChangeName}
          />
        </View>
        {children}
      </View>
      {hasReason && (
        <View style={styles.reasons}>
          <FormErrorMessage message={nameError} nativeID={nameErrorId} />
          {reasons.map((reason, index) => (
            <FormErrorMessage key={index} message={reason} />
          ))}
        </View>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  heading: { borderBottomWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: cardPadding },
  name: { flex: 1, minWidth: 0 },
  reasons: { gap: 5, paddingHorizontal: cardPadding, paddingBottom: 9 },
}));
