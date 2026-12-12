import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { spacing } from '../../theme/theme.domain';
import type { PasteMenuProps } from '../task.domain';

export function PasteMenu({ isOpen, firstStep, lastStep, onPaste, onClose }: PasteMenuProps) {
  return (
    <Dialog title="Paste copied steps" isOpen={isOpen} isDismissible onClose={onClose}>
      <View style={styles.options}>
        {firstStep !== undefined && (
          <Button
            title={`Paste before ${toName(firstStep.title)}`}
            variant="secondary"
            onPress={() => onPaste({ type: 'before', key: firstStep.key })}
          />
        )}
        {lastStep !== undefined && (
          <Button
            title={`Paste after ${toName(lastStep.title)}`}
            variant="secondary"
            onPress={() => onPaste({ type: 'after', key: lastStep.key })}
          />
        )}
        <Button
          title="Paste at the end"
          variant="secondary"
          onPress={() => onPaste({ type: 'end' })}
        />
      </View>
    </Dialog>
  );
}

function toName(title: string): string {
  return title.trim() === '' ? 'the selected step' : title.trim();
}

const styles = StyleSheet.create({
  options: { gap: spacing.sm },
});
