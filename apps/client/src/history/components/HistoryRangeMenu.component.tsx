import { historyRangeChoices } from '@run-my-day/core/history-screen';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { spacing } from '../../theme/theme.domain';
import type { HistoryRangeMenuProps } from '../history.domain';

export function HistoryRangeMenu({ isOpen, range, onChoose, onClose }: HistoryRangeMenuProps) {
  return (
    <Dialog title="Date range" isOpen={isOpen} isDismissible onClose={onClose}>
      <View role="radiogroup" aria-label="Date range" style={styles.choices}>
        {historyRangeChoices.map(choice => (
          <Button
            key={choice.value}
            title={choice.label}
            variant={choice.value === range ? 'primary' : 'secondary'}
            onPress={() => onChoose(choice.value)}
          />
        ))}
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  choices: { gap: spacing.sm },
});
