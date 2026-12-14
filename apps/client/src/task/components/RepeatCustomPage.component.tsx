import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { RepeatCustomPageProps } from '../repeat.domain';
import { RepeatCustomFields } from './RepeatCustomFields.component';
import { RepeatEndsFields } from './RepeatEndsFields.component';

export function RepeatCustomPage({ onBack, ...props }: RepeatCustomPageProps) {
  const { repeat, repeatError, canEdit, onChangeRepeat } = props;

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <IconButton label="Back to the date picker" icon={ArrowLeft} onPress={onBack} />
        <ThemedText style={styles.title}>Custom repeat</ThemedText>
      </View>
      <RepeatCustomFields {...props} />
      {repeat.type !== 'specificDates' && (
        <RepeatEndsFields repeat={repeat} canEdit={canEdit} onChangeRepeat={onChangeRepeat} />
      )}
      <FormErrorMessage message={repeatError} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1 },
});
