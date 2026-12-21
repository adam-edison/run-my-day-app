import {
  type StepItem,
  type StepPastePosition,
  toItemKey,
  toItemName,
} from '@run-my-day/core/task-editor';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { spacing } from '../../theme/theme.domain';
import type { PasteMenuProps } from '../step-list-bar.domain';

export function PasteMenu({ isOpen, selection, onPaste, onClose }: PasteMenuProps) {
  const { items, isPasteAllowed } = selection;
  const beforeOptions = items.slice(0, 1).map(item => toPasteOption(item, 'before'));
  const afterOptions = items.slice(-1).map(item => toPasteOption(item, 'after'));
  const options = [
    ...beforeOptions,
    ...afterOptions,
    { title: 'Paste at the end', position: { type: 'end' as const } },
  ];

  return (
    <Dialog title="Paste copied steps" isOpen={isOpen} isDismissible onClose={onClose}>
      <View style={styles.options}>
        {options.map(({ title, position }) => (
          <Button
            key={position.type}
            title={title}
            variant="secondary"
            disabled={!isPasteAllowed(position)}
            onPress={() => onPaste(position)}
          />
        ))}
      </View>
    </Dialog>
  );
}

function toPasteOption(
  item: StepItem,
  type: 'before' | 'after'
): { title: string; position: StepPastePosition } {
  const position = { type, key: toItemKey(item) };
  return { title: `Paste ${type} ${toItemName(item)}`, position };
}

const styles = StyleSheet.create({
  options: { gap: spacing.sm },
});
