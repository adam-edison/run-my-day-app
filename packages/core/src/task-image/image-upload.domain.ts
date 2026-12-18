import type { TaskImage, UploadTaskImageRequest } from './task-image.domain';

export type ImageUploadRejection =
  'tooLarge' | 'wrongType' | 'taskLocked' | 'notFound' | 'unauthorized' | 'failed';

export type UploadImageResult =
  { type: 'uploaded'; image: TaskImage } | { type: 'rejected'; rejection: ImageUploadRejection };

export interface TaskImageApiInterface {
  uploadImage(request: UploadTaskImageRequest, signal: AbortSignal): Promise<UploadImageResult>;
}

export interface ImageUploadEffects {
  insertImage(markdown: string): void;
}

interface ImageUploadInput {
  taskId: string;
}

interface ImageUploadContext extends ImageUploadInput {
  rejection: ImageUploadRejection | null;
  chosenImage: File | null;
}

export type ImageUploadEvent =
  | { type: 'imageChosen'; image: File }
  | { type: 'uploaded'; image: TaskImage }
  | { type: 'rejected'; rejection: ImageUploadRejection };

export interface ImageUploadMachineTypes {
  context: ImageUploadContext;
  events: ImageUploadEvent;
  input: ImageUploadInput;
}

export interface ImageUploadPieceInput {
  context: ImageUploadContext;
  event: ImageUploadEvent;
}
