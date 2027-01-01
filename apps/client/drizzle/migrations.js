// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import m0000 from './20261217075721_device_data/migration.sql';
import m0001 from './20261222000253_music_catalog/migration.sql';
import m0002 from './20261222060839_routine_run/migration.sql';
import m0003 from './20261226124419_task_view/migration.sql';
import m0004 from './20261226135641_task_views_loaded/migration.sql';
import m0005 from './20261226161927_task_values/migration.sql';
import m0006 from './20261226180517_calendar_read/migration.sql';
import m0007 from './20261226223923_track_genres/migration.sql';
import m0008 from './20261226223934_drop_joined_genre/migration.sql';
import m0009 from './20261227184301_playlists/migration.sql';
import m0010 from './20261228032842_track_album_order/migration.sql';
import m0011 from './20261228093918_labels/migration.sql';
import m0012 from './20261228163044_track_files/migration.sql';
import m0013 from './20261228163045_drop_inbox_status/migration.sql';
import m0014 from './20261229164701_kept_music/migration.sql';
import m0015 from './20261229182806_background_tasks/migration.sql';
import m0016 from './20261229190002_running_device/migration.sql';
import m0017 from './20261229195656_scanned_files/migration.sql';
import m0018 from './20261229200646_track_plays/migration.sql';
import m0019 from './20261231063450_track_known_files/migration.sql';
import m0020 from './20261231094551_tracks_before_scan/migration.sql';
import m0021 from './20261231103756_missing_files/migration.sql';
import m0022 from './20261231124652_task_speech_texts/migration.sql';
import m0023 from './20261231144405_blocks/migration.sql';
import m0024 from './20261231144406_drop_older_runs/migration.sql';
import m0025 from './20261231182102_early_step_ends/migration.sql';
import m0026 from './20261231195230_default_sound/migration.sql';
import m0027 from './20261231202418_run_items/migration.sql';
import m0028 from './20261231213530_announcement_volume/migration.sql';
import m0029 from './20261231215210_run_music/migration.sql';
import m0030 from './20270101005025_own_sounds/migration.sql';
import m0031 from './20270101144546_announcement_settings/migration.sql';
import m0032 from './20270101163152_blocks_calendar_reads/migration.sql';
import m0033 from './20270101180838_rules_for_drizzle_1/migration.sql';
import m0034 from './20270101230654_last_task_runs/migration.sql';

export default {
  migrations: {
    '20261217075721_device_data': m0000,
    '20261222000253_music_catalog': m0001,
    '20261222060839_routine_run': m0002,
    '20261226124419_task_view': m0003,
    '20261226135641_task_views_loaded': m0004,
    '20261226161927_task_values': m0005,
    '20261226180517_calendar_read': m0006,
    '20261226223923_track_genres': m0007,
    '20261226223934_drop_joined_genre': m0008,
    '20261227184301_playlists': m0009,
    '20261228032842_track_album_order': m0010,
    '20261228093918_labels': m0011,
    '20261228163044_track_files': m0012,
    '20261228163045_drop_inbox_status': m0013,
    '20261229164701_kept_music': m0014,
    '20261229182806_background_tasks': m0015,
    '20261229190002_running_device': m0016,
    '20261229195656_scanned_files': m0017,
    '20261229200646_track_plays': m0018,
    '20261231063450_track_known_files': m0019,
    '20261231094551_tracks_before_scan': m0020,
    '20261231103756_missing_files': m0021,
    '20261231124652_task_speech_texts': m0022,
    '20261231144405_blocks': m0023,
    '20261231144406_drop_older_runs': m0024,
    '20261231182102_early_step_ends': m0025,
    '20261231195230_default_sound': m0026,
    '20261231202418_run_items': m0027,
    '20261231213530_announcement_volume': m0028,
    '20261231215210_run_music': m0029,
    '20270101005025_own_sounds': m0030,
    '20270101144546_announcement_settings': m0031,
    '20270101163152_blocks_calendar_reads': m0032,
    '20270101180838_rules_for_drizzle_1': m0033,
    '20270101230654_last_task_runs': m0034,
  },
};
