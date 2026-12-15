import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { spacing } from '../../theme/theme.domain';
import { type CustomRepeatPageProps, repeatTypeChoices, repeatTypeHint } from '../repeat.domain';
import { RepeatIntervalFields } from './RepeatIntervalFields.component';
import { RepeatSpecificDates } from './RepeatSpecificDates.component';

export function RepeatCustomPage(props: CustomRepeatPageProps) {
  const { draft, error, canEdit, onChooseType } = props;

  return (
    <View style={styles.page}>
      <ChoiceField
        label="Repeat by"
        description={repeatTypeHint}
        choices={repeatTypeChoices}
        selectedValue={draft.type}
        emptyLabel="By due dates"
        disabled={!canEdit}
        isStacked
        onChoose={onChooseType}
      />
      {draft.type === 'specificDates' ? (
        <RepeatSpecificDates {...props} />
      ) : (
        <RepeatIntervalFields {...props} />
      )}
      <FormErrorMessage message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing.md },
});
