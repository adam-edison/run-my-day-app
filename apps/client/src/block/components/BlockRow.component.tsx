import { toBlockOutlook } from '@run-my-day/core/block-screen';

import { ItemRow } from '../../navigation/components/ItemRow.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { BlockRowProps } from '../block.domain';
import { toBlockRowLabel } from '../block.messages';
import { OverText } from './OverText.component';

export function BlockRow({ block, moment, isStriped }: BlockRowProps) {
  const styles = useStyles();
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
      style={[styles.row, isStriped && styles.stripedRow]}
    />
  );
}

const useStyles = themedStyles(colors => ({
  row: { paddingRight: 5 },
  stripedRow: { backgroundColor: colors.stripe },
}));
