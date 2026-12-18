import { IMAGE_MAX_MEGABYTES, type ImageUploadRejection } from '@run-my-day/core/task-image';

export const ADD_IMAGE_TEXTS = {
  title: 'Add image',
  busyTitle: 'Uploading image...',
};

export const IMAGE_UPLOAD_ERRORS: Record<ImageUploadRejection, string> = {
  tooLarge: `This image is larger than ${IMAGE_MAX_MEGABYTES} MB.`,
  wrongType: 'Choose a JPEG or PNG image.',
  taskLocked: 'This task was made Done or Canceled elsewhere, so images cannot be added.',
  notFound: 'This task could not be found.',
  unauthorized: 'Your session expired, so the image was not uploaded.',
  failed: 'The image did not upload. Try again.',
};
