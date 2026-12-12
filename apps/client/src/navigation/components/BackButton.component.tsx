import { router } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';

import { IconButton } from '../../form/components/IconButton.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';

export function BackButton() {
  useScreenHeaderActions({
    start: <IconButton label="Back" icon={ArrowLeft} onPress={goBack} />,
    end: null,
  });

  return null;
}

function goBack() {
  if (router.canGoBack()) {
    router.back();
    return;
  }

  router.replace('/tasks');
}
