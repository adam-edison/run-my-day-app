import { SheetChoiceRow } from '../../layout/components/SheetChoiceRow.component';
import type { BlockChoiceRowProps } from '../block.domain';

export function BlockChoiceRow({ choice, onPress }: BlockChoiceRowProps) {
  return <SheetChoiceRow name={choice.name} text={choice.text} onPress={onPress} />;
}
