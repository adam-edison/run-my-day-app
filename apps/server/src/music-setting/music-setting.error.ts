export class UnknownPlaylistError extends Error {
  constructor() {
    super('The music names a playlist that does not exist.');
    this.name = 'UnknownPlaylistError';
  }
}
