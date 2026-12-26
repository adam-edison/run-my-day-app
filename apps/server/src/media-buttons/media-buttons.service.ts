import type { MediaButtons, SaveMediaButtonRequest } from '@run-my-day/core/media-buttons';

import type {
  MediaButtonsRepositoryInterface,
  MediaButtonsServiceInput,
  MediaButtonsServiceInterface,
} from './media-buttons.domain';

export class MediaButtonsService implements MediaButtonsServiceInterface {
  private readonly mediaButtonsRepository: MediaButtonsRepositoryInterface;
  private readonly userId: string;

  constructor({ signedInUser, mediaButtonsRepository }: MediaButtonsServiceInput) {
    this.userId = signedInUser.id;
    this.mediaButtonsRepository = mediaButtonsRepository;
  }

  findMediaButtons(): Promise<MediaButtons> {
    return this.mediaButtonsRepository.findMediaButtons(this.userId);
  }

  async saveMediaButton(request: SaveMediaButtonRequest): Promise<MediaButtons> {
    await this.mediaButtonsRepository.saveMediaButton(this.userId, request);
    return this.findMediaButtons();
  }
}
