export class OwnSoundNotFoundError extends Error {
  constructor() {
    super('Sound not found');
    this.name = 'OwnSoundNotFoundError';
  }
}
