import { toBlockOutlook } from '@run-my-day/core/block-screen';
import { StyleSheet } from 'react-native';

import { ItemRow } from '../../navigation/components/ItemRow.component';
import type { BlockRowProps } from '../block.domain';
import { toBlockRowLabel } from '../block.messages';
import { OverText } from './OverText.component';

export function BlockRow({ block, moment, isStriped }: BlockRowProps) {
  const { id, name } = block;
  const outlook = toBlockOutlook(block, moment);
  const { nextText, overMinutes } = outlook;

  return (
    <ItemRow
      pathname="/blocks/[id]"
      id={id}
      label={toBlockRowLabel(name, outlook)}
      name={name}
      text={nextText ?? ''}
      badge={overMinutes > 0 ? <OverText minutes={overMinutes} /> : undefined}
      isStriped={isStriped}
      style={styles.row}
    />
  );
}

const styles = StyleSheet.create({
  row: { paddingRight: 5 },
});
