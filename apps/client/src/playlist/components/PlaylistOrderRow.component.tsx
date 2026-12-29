import { playlistOrderSchema } from '@run-my-day/core/playlist';
import IterationCw from 'lucide-react-native/icons/iteration-cw';

import { ChoiceMenu } from '../../form/components/ChoiceMenu.component';
import { DetailIcon } from '../../task/components/DetailIcon.component';
import { DetailRow } from '../../layout/components/DetailRow.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import type { PlaylistOrderRowProps } from '../playlist.domain';
import { ORDER_LABELS } from '../playlist.messages';

const choices = playlistOrderSchema.options.map(value => ({ value, label: ORDER_LABELS[value] }));

export function PlaylistOrderRow({ order, canEdit, onChoose }: PlaylistOrderRowProps) {
  const menu = useMenuAnchor();

  return (
    <>
      <DetailRow
        label="Order"
        value={ORDER_LABELS[order]}
        icon={<DetailIcon icon={IterationCw} />}
        arrow="menu"
        canPress={canEdit}
        isMenuOpen={menu.isOpen}
        onPress={menu.open}
      />
      <ChoiceMenu
        label="Order"
        menu={menu}
        choices={choices}
        selectedValue={order}
        onChoose={value => {
          const chosen = playlistOrderSchema.parse(value);
          onChoose(chosen);
        }}
      />
    </>
  );
}
