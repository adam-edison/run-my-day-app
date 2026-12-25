import ArrowLeft from 'lucide-react-native/icons/arrow-left';

import { IconButton } from '../../form/components/IconButton.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { goBackOr } from '../go-back';
import type { BackButtonProps } from '../navigation.domain';

export function BackButton({ fallback = '/' }: BackButtonProps) {
  useScreenHeaderActions({
    start: <IconButton label="Back" icon={ArrowLeft} isInBar onPress={() => goBackOr(fallback)} />,
    end: null,
  });

  return null;
}
