import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';

export function MusicLoadFailure({ retryLoad }: { retryLoad: () => void }) {
  return (
    <>
      <FormErrorMessage message="Your music folders could not be loaded." />
      <Button title="Try again" onPress={retryLoad} />
    </>
  );
}
