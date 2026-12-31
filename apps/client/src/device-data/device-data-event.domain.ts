export type DeviceDataListener = (event: DeviceDataEvent, changedTaskId?: string) => void;

export type DeviceDataEvent =
  | 'changeQueued'
  | 'runsQueued'
  | 'changeSent'
  | 'changeNoticed'
  | 'copyReplaced'
  | 'runsChanged'
  | 'refusalRecorded'
  | 'calendarRead'
  | 'calendarDisconnected'
  | 'commentsChanged'
  | 'missingFilesChanged'
  | 'ownSoundChanged'
  | 'volumeChanged';
