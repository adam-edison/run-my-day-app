import type {
  TaskImageApiInterface,
  UploadImageResult,
  UploadTaskImageRequest,
} from '@run-my-day/core/task-image';

export class TaskImageApiFake implements TaskImageApiInterface {
  readonly uploads: UploadTaskImageRequest[] = [];
  private readonly answers: UploadImageResult[];
  private nextNumber = 1;

  constructor(answers: UploadImageResult[] = []) {
    this.answers = [...answers];
  }

  async uploadImage(request: UploadTaskImageRequest): Promise<UploadImageResult> {
    this.uploads.push(request);
    const answer = this.answers.shift();

    if (answer !== undefined) {
      return answer;
    }

    const id = `00000000-0000-4000-9000-${String(this.nextNumber).padStart(12, '0')}`;
    this.nextNumber += 1;
    return { type: 'uploaded', image: { id } };
  }
}
