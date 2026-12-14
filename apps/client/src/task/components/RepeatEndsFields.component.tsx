import { StyleSheet, View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import type { RepeatEndsFieldsProps } from '../repeat.domain';
import { RepeatEndsChoice } from './RepeatEndsChoice.component';
import { RepeatEndsInputs } from './RepeatEndsInputs.component';

export function RepeatEndsFields(props: RepeatEndsFieldsProps) {
  return (
    <View style={styles.section}>
      <RepeatEndsChoice {...props} isLabelShown />
      <RepeatEndsInputs {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
});
