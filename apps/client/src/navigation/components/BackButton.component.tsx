import ArrowLeft from 'lucide-react-native/icons/arrow-left';

import { IconButton } from '../../form/components/IconButton.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { goBackOr } from '../go-back';

export function BackButton() {
  useScreenHeaderActions({
    start: <IconButton label="Back" icon={ArrowLeft} onPress={() => goBackOr('/')} />,
    end: null,
  });

  return null;
}
