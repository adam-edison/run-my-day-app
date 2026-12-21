import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import { StyleSheet, View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import type { MoveButtonsProps } from '../row-controls.domain';
import { IconButton } from './IconButton.component';

export function MoveButtons({ name, onMoveUp, onMoveDown }: MoveButtonsProps) {
  return (
    <View style={styles.actions}>
      <IconButton
        label={`Move ${name} up`}
        icon={ChevronUp}
        disabled={onMoveUp === null}
        onPress={() => onMoveUp?.()}
      />
      <IconButton
        label={`Move ${name} down`}
        icon={ChevronDown}
        disabled={onMoveDown === null}
        onPress={() => onMoveDown?.()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.xs },
});
