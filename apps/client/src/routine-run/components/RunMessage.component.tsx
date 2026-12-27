import { StyleSheet, View } from 'react-native';

import { ClosableToast } from '../../layout/components/ClosableToast.component';
import { spacing } from '../../theme/theme.domain';
import { useRunMessage } from '../hooks/use-routine-run.hook';
import { toRunMessageText } from '../routine-run.messages';

export function RunMessage() {
  const { message, onClose } = useRunMessage();

  return (
    <View style={message !== null && styles.shown}>
      <ClosableToast
        message={message === null ? null : toRunMessageText(message)}
        onClose={onClose}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  shown: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
});
