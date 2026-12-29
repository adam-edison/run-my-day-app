import { useId } from 'react';
import { View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { EditorHeadingProps } from '../editor.domain';
import { EditorTitleField } from './EditorTitleField.component';
import { FormErrorMessage } from './FormErrorMessage.component';

export function EditorHeading({
  label = 'Name',
  name,
  nameError,
  reasons,
  canEdit,
  onChangeName,
  children,
}: EditorHeadingProps) {
  const styles = useStyles();
  const nameErrorId = useId();
  const hasReason = nameError !== null || reasons.some(reason => reason !== null);

  return (
    <View style={styles.heading}>
      <View style={styles.row}>
        <View style={styles.name}>
          <EditorTitleField
            label={label}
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
