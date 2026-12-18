import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import { StyleSheet, View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import type { MoveButtonsProps } from '../row-controls.domain';
import { IconButton } from './IconButton.component';

export function MoveButtons({ name, index, count, canMove, onMove }: MoveButtonsProps) {
  return (
    <View style={styles.actions}>
      <IconButton
        label={`Move ${name} up`}
        icon={ChevronUp}
        disabled={!canMove || index === 0}
        onPress={() => onMove(index - 1)}
      />
      <IconButton
        label={`Move ${name} down`}
        icon={ChevronDown}
        disabled={!canMove || index === count - 1}
        onPress={() => onMove(index + 1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.xs },
});
