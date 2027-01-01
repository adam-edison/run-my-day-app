// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import journal from './meta/_journal.json';
import m0000 from './0000_device_data.sql';
import m0001 from './0001_music_catalog.sql';
import m0002 from './0002_routine_run.sql';
import m0003 from './0003_task_view.sql';
import m0004 from './0004_task_views_loaded.sql';
import m0005 from './0005_task_values.sql';
import m0006 from './0006_calendar_read.sql';
import m0007 from './0007_track_genres.sql';
import m0008 from './0008_drop_joined_genre.sql';
import m0009 from './0009_playlists.sql';
import m0010 from './0010_track_album_order.sql';
import m0011 from './0011_labels.sql';
import m0012 from './0012_track_files.sql';
import m0013 from './0013_drop_inbox_status.sql';
import m0014 from './0014_kept_music.sql';
import m0015 from './0015_background_tasks.sql';
import m0016 from './0016_running_device.sql';
import m0017 from './0017_scanned_files.sql';
import m0018 from './0018_track_plays.sql';
import m0019 from './0019_track_known_files.sql';
import m0020 from './0020_tracks_before_scan.sql';
import m0021 from './0021_missing_files.sql';
import m0022 from './0022_task_speech_texts.sql';
import m0023 from './0023_blocks.sql';
import m0024 from './0024_drop_older_runs.sql';
import m0025 from './0025_early_step_ends.sql';
import m0026 from './0026_default_sound.sql';
import m0027 from './0027_run_items.sql';
import m0028 from './0028_announcement_volume.sql';
import m0029 from './0029_run_music.sql';
import m0030 from './0030_own_sounds.sql';
import m0031 from './0031_announcement_settings.sql';
import m0032 from './0032_blocks_calendar_reads.sql';

export default {
  journal,
  migrations: {
    m0000,
    m0001,
    m0002,
    m0003,
    m0004,
    m0005,
    m0006,
    m0007,
    m0008,
    m0009,
    m0010,
    m0011,
    m0012,
    m0013,
    m0014,
    m0015,
    m0016,
    m0017,
    m0018,
    m0019,
    m0020,
    m0021,
    m0022,
    m0023,
    m0024,
    m0025,
    m0026,
    m0027,
    m0028,
    m0029,
    m0030,
    m0031,
    m0032,
  },
};
