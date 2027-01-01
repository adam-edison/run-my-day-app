DROP INDEX "activity_log_run_started_index";--> statement-breakpoint
CREATE INDEX "activity_log_run_started_index" ON "activity_log" ("user_id","item_id","occurred_at") WHERE "event_type" = 'runStarted';--> statement-breakpoint
DROP INDEX "block_user_id_name_index";--> statement-breakpoint
CREATE UNIQUE INDEX "block_user_id_name_index" ON "block" ("user_id",lower("name")) WHERE not "is_archived";--> statement-breakpoint
ALTER TABLE "backup_status" DROP CONSTRAINT "backup_status_one_row", ADD CONSTRAINT "backup_status_one_row" CHECK ("id" = 1);--> statement-breakpoint
ALTER TABLE "task" DROP CONSTRAINT "task_title_is_nonblank", ADD CONSTRAINT "task_title_is_nonblank" CHECK ("title" <> '');--> statement-breakpoint
ALTER TABLE "step" DROP CONSTRAINT "step_title_is_nonblank", ADD CONSTRAINT "step_title_is_nonblank" CHECK ("title" <> '');--> statement-breakpoint
ALTER TABLE "step" DROP CONSTRAINT "step_estimate_is_positive", ADD CONSTRAINT "step_estimate_is_positive" CHECK ("estimate_seconds" > 0);--> statement-breakpoint
ALTER TABLE "day_and_time_settings" DROP CONSTRAINT "day_and_time_settings_time_zone_is_nonblank", ADD CONSTRAINT "day_and_time_settings_time_zone_is_nonblank" CHECK ("time_zone" <> '');--> statement-breakpoint
ALTER TABLE "day_and_time_settings" DROP CONSTRAINT "day_and_time_settings_first_day_of_week_is_a_day", ADD CONSTRAINT "day_and_time_settings_first_day_of_week_is_a_day" CHECK ("first_day_of_week" in ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'));--> statement-breakpoint
ALTER TABLE "task" DROP CONSTRAINT "task_due_time_has_a_due_date", ADD CONSTRAINT "task_due_time_has_a_due_date" CHECK ("due_time" is null or "due_date" is not null);--> statement-breakpoint
ALTER TABLE "step" DROP CONSTRAINT "step_status_is_known", ADD CONSTRAINT "step_status_is_known" CHECK ("status" in ('ready', 'current', 'background', 'interrupted', 'done'));--> statement-breakpoint
ALTER TABLE "step" DROP CONSTRAINT "step_time_spent_is_positive", ADD CONSTRAINT "step_time_spent_is_positive" CHECK ("time_spent_seconds" > 0);--> statement-breakpoint
ALTER TABLE "task" DROP CONSTRAINT "task_status_is_known", ADD CONSTRAINT "task_status_is_known" CHECK ("status" in ('ready', 'started', 'done', 'canceled', 'archived'));--> statement-breakpoint
ALTER TABLE "task" DROP CONSTRAINT "task_repeat_has_a_due_date", ADD CONSTRAINT "task_repeat_has_a_due_date" CHECK ("repeat" is null or "due_date" is not null);--> statement-breakpoint
ALTER TABLE "day_and_time_settings" DROP CONSTRAINT "day_and_time_settings_time_zone_mode_is_known", ADD CONSTRAINT "day_and_time_settings_time_zone_mode_is_known" CHECK ("time_zone_mode" in ('automatic', 'fixed'));--> statement-breakpoint
ALTER TABLE "routine" DROP CONSTRAINT "routine_name_is_nonblank", ADD CONSTRAINT "routine_name_is_nonblank" CHECK ("name" <> '');--> statement-breakpoint
ALTER TABLE "task" DROP CONSTRAINT "task_priority_is_known", ADD CONSTRAINT "task_priority_is_known" CHECK ("priority" in ('none', 'low', 'medium', 'high', 'urgent'));--> statement-breakpoint
ALTER TABLE "task_view" DROP CONSTRAINT "task_view_name_is_nonblank", ADD CONSTRAINT "task_view_name_is_nonblank" CHECK ("name" <> '');--> statement-breakpoint
ALTER TABLE "step" DROP CONSTRAINT "step_loop_count_is_in_range", ADD CONSTRAINT "step_loop_count_is_in_range" CHECK ("loop_count" BETWEEN 1 AND 999);--> statement-breakpoint
ALTER TABLE "task_comment" DROP CONSTRAINT "task_comment_text_is_nonblank", ADD CONSTRAINT "task_comment_text_is_nonblank" CHECK ("text" <> '');--> statement-breakpoint
ALTER TABLE "google_calendar_connection" DROP CONSTRAINT "google_calendar_connection_encrypted_refresh_token_is_nonblank", ADD CONSTRAINT "google_calendar_connection_encrypted_refresh_token_is_nonblank" CHECK ("encrypted_refresh_token" <> '');--> statement-breakpoint
ALTER TABLE "task_image" DROP CONSTRAINT "task_image_content_type_is_known", ADD CONSTRAINT "task_image_content_type_is_known" CHECK ("content_type" in ('image/jpeg', 'image/png'));--> statement-breakpoint
ALTER TABLE "task" DROP CONSTRAINT "task_optional_due_has_a_due_date", ADD CONSTRAINT "task_optional_due_has_a_due_date" CHECK (not "is_due_optional" or "due_date" is not null);--> statement-breakpoint
ALTER TABLE "calendar_event" DROP CONSTRAINT "calendar_event_google_event_id_is_nonblank", ADD CONSTRAINT "calendar_event_google_event_id_is_nonblank" CHECK ("google_event_id" <> '');--> statement-breakpoint
ALTER TABLE "calendar_event" DROP CONSTRAINT "calendar_event_kind_is_known", ADD CONSTRAINT "calendar_event_kind_is_known" CHECK ("kind" in ('timed', 'allDay'));--> statement-breakpoint
ALTER TABLE "calendar_event" DROP CONSTRAINT "calendar_event_times_match_kind", ADD CONSTRAINT "calendar_event_times_match_kind" CHECK (case
        when "kind" = 'timed' then "starts_at" is not null and "ends_at" is not null and "start_date" is null and "end_date" is null
        when "kind" = 'allDay' then "start_date" is not null and "end_date" is not null and "starts_at" is null and "ends_at" is null
        else false
      end);--> statement-breakpoint
ALTER TABLE "step_group" DROP CONSTRAINT "step_group_name_is_nonblank", ADD CONSTRAINT "step_group_name_is_nonblank" CHECK ("name" <> '');--> statement-breakpoint
ALTER TABLE "step_group" DROP CONSTRAINT "step_group_loop_count_is_in_range", ADD CONSTRAINT "step_group_loop_count_is_in_range" CHECK ("loop_count" BETWEEN 1 AND 999);--> statement-breakpoint
ALTER TABLE "step_group" DROP CONSTRAINT "step_group_position_is_in_range", ADD CONSTRAINT "step_group_position_is_in_range" CHECK ("position" >= 0);--> statement-breakpoint
ALTER TABLE "step" DROP CONSTRAINT "step_finished_rounds_is_in_range", ADD CONSTRAINT "step_finished_rounds_is_in_range" CHECK ("finished_rounds" >= 0);--> statement-breakpoint
ALTER TABLE "step" DROP CONSTRAINT "step_finished_loops_is_in_range", ADD CONSTRAINT "step_finished_loops_is_in_range" CHECK ("finished_loops" >= 0);--> statement-breakpoint
ALTER TABLE "calendar_watch" DROP CONSTRAINT "calendar_watch_calendar_id_is_nonblank", ADD CONSTRAINT "calendar_watch_calendar_id_is_nonblank" CHECK ("calendar_id" <> '');--> statement-breakpoint
ALTER TABLE "calendar_watch" DROP CONSTRAINT "calendar_watch_channel_id_is_nonblank", ADD CONSTRAINT "calendar_watch_channel_id_is_nonblank" CHECK ("channel_id" <> '');--> statement-breakpoint
ALTER TABLE "calendar_watch" DROP CONSTRAINT "calendar_watch_resource_id_is_nonblank", ADD CONSTRAINT "calendar_watch_resource_id_is_nonblank" CHECK ("resource_id" <> '');--> statement-breakpoint
ALTER TABLE "calendar_watch" DROP CONSTRAINT "calendar_watch_address_is_nonblank", ADD CONSTRAINT "calendar_watch_address_is_nonblank" CHECK ("address" <> '');--> statement-breakpoint
ALTER TABLE "calendar_settings" DROP CONSTRAINT "calendar_settings_days_ahead_is_allowed", ADD CONSTRAINT "calendar_settings_days_ahead_is_allowed" CHECK ("days_ahead" between 2 and 90);--> statement-breakpoint
ALTER TABLE "task" DROP CONSTRAINT "task_status_before_done_is_known", ADD CONSTRAINT "task_status_before_done_is_known" CHECK ("status_before_done" in ('ready', 'started', 'done', 'canceled', 'archived'));--> statement-breakpoint
ALTER TABLE "playlist" DROP CONSTRAINT "playlist_name_is_nonblank", ADD CONSTRAINT "playlist_name_is_nonblank" CHECK ("name" <> '');--> statement-breakpoint
ALTER TABLE "track" DROP CONSTRAINT "track_length_is_positive", ADD CONSTRAINT "track_length_is_positive" CHECK ("length_in_seconds" > 0);--> statement-breakpoint
ALTER TABLE "category" DROP CONSTRAINT "category_name_is_nonblank", ADD CONSTRAINT "category_name_is_nonblank" CHECK ("name" <> '');--> statement-breakpoint
ALTER TABLE "category" DROP CONSTRAINT "category_color_is_known", ADD CONSTRAINT "category_color_is_known" CHECK ("color" in ('berryRed', 'red', 'orange', 'yellow', 'oliveGreen', 'limeGreen', 'green', 'mintGreen', 'teal', 'skyBlue', 'lightBlue', 'blue', 'grape', 'violet', 'lavender', 'magenta', 'salmon', 'charcoal', 'grey', 'taupe'));--> statement-breakpoint
ALTER TABLE "tag" DROP CONSTRAINT "tag_name_is_nonblank", ADD CONSTRAINT "tag_name_is_nonblank" CHECK ("name" <> '');--> statement-breakpoint
ALTER TABLE "tag" DROP CONSTRAINT "tag_is_not_inside_itself", ADD CONSTRAINT "tag_is_not_inside_itself" CHECK ("parent_id" <> "id");--> statement-breakpoint
ALTER TABLE "tag" DROP CONSTRAINT "tag_color_is_known", ADD CONSTRAINT "tag_color_is_known" CHECK ("color" in ('berryRed', 'red', 'orange', 'yellow', 'oliveGreen', 'limeGreen', 'green', 'mintGreen', 'teal', 'skyBlue', 'lightBlue', 'blue', 'grape', 'violet', 'lavender', 'magenta', 'salmon', 'charcoal', 'grey', 'taupe'));--> statement-breakpoint
ALTER TABLE "playlist" DROP CONSTRAINT "playlist_order_is_known", ADD CONSTRAINT "playlist_order_is_known" CHECK ("order" in ('inOrder', 'shuffle'));--> statement-breakpoint
ALTER TABLE "step" DROP CONSTRAINT "step_finished_outer_rounds_is_in_range", ADD CONSTRAINT "step_finished_outer_rounds_is_in_range" CHECK ("finished_outer_rounds" >= 0);--> statement-breakpoint
ALTER TABLE "task" DROP CONSTRAINT "task_due_time_zone_has_a_due_time", ADD CONSTRAINT "task_due_time_zone_has_a_due_time" CHECK ("due_time_zone" is null or "due_time" is not null);--> statement-breakpoint
ALTER TABLE "block_entry" DROP CONSTRAINT "block_entry_is_routine_or_view", ADD CONSTRAINT "block_entry_is_routine_or_view" CHECK (num_nonnulls("routine_id", "task_view_id") = 1);--> statement-breakpoint
ALTER TABLE "block" DROP CONSTRAINT "block_name_is_nonblank", ADD CONSTRAINT "block_name_is_nonblank" CHECK ("name" <> '');--> statement-breakpoint
ALTER TABLE "block" DROP CONSTRAINT "block_buffer_minutes_is_in_range", ADD CONSTRAINT "block_buffer_minutes_is_in_range" CHECK ("buffer_minutes" between 0 and 240);--> statement-breakpoint
ALTER TABLE "step" DROP CONSTRAINT "step_elapsed_is_not_negative", ADD CONSTRAINT "step_elapsed_is_not_negative" CHECK ("elapsed_seconds" >= 0);--> statement-breakpoint
ALTER TABLE "default_sound" DROP CONSTRAINT "default_sound_sound_is_nonblank", ADD CONSTRAINT "default_sound_sound_is_nonblank" CHECK ("sound" <> '');--> statement-breakpoint
ALTER TABLE "routine_entry" DROP CONSTRAINT "routine_entry_is_task_routine_or_view", ADD CONSTRAINT "routine_entry_is_task_routine_or_view" CHECK (num_nonnulls("task_id", "inner_routine_id", "task_view_id") = 1);--> statement-breakpoint
ALTER TABLE "routine" DROP CONSTRAINT "routine_music_type_is_known", ADD CONSTRAINT "routine_music_type_is_known" CHECK ("music_type" in ('alreadyPlaying', 'silence', 'playlist'));--> statement-breakpoint
ALTER TABLE "routine" DROP CONSTRAINT "routine_music_playlist_is_set", ADD CONSTRAINT "routine_music_playlist_is_set" CHECK (("music_playlist_id" IS NOT NULL) = ("music_type" = 'playlist'));--> statement-breakpoint
ALTER TABLE "step" DROP CONSTRAINT "step_music_type_is_known", ADD CONSTRAINT "step_music_type_is_known" CHECK ("music_type" in ('alreadyPlaying', 'silence', 'playlist', 'track'));--> statement-breakpoint
ALTER TABLE "step" DROP CONSTRAINT "step_music_playlist_is_set", ADD CONSTRAINT "step_music_playlist_is_set" CHECK (("music_playlist_id" IS NOT NULL) = ("music_type" = 'playlist'));--> statement-breakpoint
ALTER TABLE "step" DROP CONSTRAINT "step_music_track_is_set", ADD CONSTRAINT "step_music_track_is_set" CHECK (("music_track_id" IS NOT NULL) = ("music_type" = 'track'));--> statement-breakpoint
ALTER TABLE "own_sound" DROP CONSTRAINT "own_sound_name_is_nonblank", ADD CONSTRAINT "own_sound_name_is_nonblank" CHECK ("name" <> '');--> statement-breakpoint
ALTER TABLE "step_sound" DROP CONSTRAINT "step_sound_type_is_known", ADD CONSTRAINT "step_sound_type_is_known" CHECK ("type" in ('announcement', 'vibration', 'builtInSound', 'ownSound', 'track'));--> statement-breakpoint
ALTER TABLE "step_sound" DROP CONSTRAINT "step_sound_built_in_sound_fits_its_type", ADD CONSTRAINT "step_sound_built_in_sound_fits_its_type" CHECK (("type" = 'builtInSound') = ("built_in_sound" is not null));--> statement-breakpoint
ALTER TABLE "step_sound" DROP CONSTRAINT "step_sound_own_sound_fits_its_type", ADD CONSTRAINT "step_sound_own_sound_fits_its_type" CHECK (("type" = 'ownSound') = ("own_sound_id" is not null));--> statement-breakpoint
ALTER TABLE "step_sound" DROP CONSTRAINT "step_sound_track_fits_its_type", ADD CONSTRAINT "step_sound_track_fits_its_type" CHECK (("type" = 'track') = ("track_id" is not null));--> statement-breakpoint
ALTER TABLE "block" DROP CONSTRAINT "block_warning_seconds_is_positive", ADD CONSTRAINT "block_warning_seconds_is_positive" CHECK ("warning_seconds" > 0);--> statement-breakpoint
ALTER TABLE "blocks_calendar" DROP CONSTRAINT "blocks_calendar_calendar_id_is_nonblank", ADD CONSTRAINT "blocks_calendar_calendar_id_is_nonblank" CHECK ("calendar_id" <> '');