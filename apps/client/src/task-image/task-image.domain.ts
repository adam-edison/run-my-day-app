import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface TaskImageApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface ImagePickerInterface {
  pickImage(): Promise<File | null>;
}

export interface ImageUploadControls {
  isUploading: boolean;
  errorMessage: string | null;
  chooseImage: () => void;
}

export interface AddImageButtonProps {
  isUploading: boolean;
  isFullWidth?: boolean;
  onPress: () => void;
}
