import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Sheet } from '../../layout/components/Sheet.component';
import { cardPadding } from '../../layout/layout.domain';
import type { BlockEntrySheetProps } from '../block.domain';
import { ViewLimitField } from './ViewLimitField.component';

export function BlockEntrySheet({
  entry,
  name,
  onChangeLimit,
  onOpenRoutine,
  onRemove,
  onClose,
}: BlockEntrySheetProps) {
  return (
    <Sheet title={name} isOpen={entry !== null} onClose={onClose}>
      {entry !== null && (
        <View style={styles.contents}>
          {'routineId' in entry ? (
            <Button title="Open the routine" onPress={() => onOpenRoutine(entry.routineId)} />
          ) : (
            <ViewLimitField
              limit={entry.limit}
              onChange={limit => onChangeLimit(entry.key, limit)}
            />
          )}
          <Button
            title="Remove from the block"
            variant="destructive"
            onPress={() => onRemove(entry.key)}
          />
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  contents: { gap: 12, paddingTop: 12, paddingHorizontal: cardPadding, paddingBottom: 10 },
});
