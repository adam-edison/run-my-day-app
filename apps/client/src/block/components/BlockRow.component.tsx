import { StyleSheet } from 'react-native';

import { ItemRow } from '../../navigation/components/ItemRow.component';
import type { BlockRowProps } from '../block.domain';
import { toBlockRowLabel } from '../block.messages';
import { OverText } from './OverText.component';

export function BlockRow({ block, outlooks, isStriped, isHighlighted = false }: BlockRowProps) {
  const { id, name } = block;
  const outlook = outlooks.get(id);
  const nextText = outlook?.nextText ?? null;
  const overMinutes = outlook?.overMinutes ?? 0;

  return (
    <ItemRow
      pathname="/blocks/[id]"
      id={id}
      label={toBlockRowLabel(name, { nextText, overMinutes })}
      name={name}
      text={nextText ?? ''}
      badge={overMinutes > 0 ? <OverText minutes={overMinutes} /> : undefined}
      isStriped={isStriped}
      isHighlighted={isHighlighted}
      style={styles.row}
    />
  );
}

const styles = StyleSheet.create({
  row: { paddingRight: 5 },
});
