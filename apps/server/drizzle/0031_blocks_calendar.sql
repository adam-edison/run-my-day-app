ALTER TABLE "google_calendar_connection" ADD COLUMN "blocks_calendar_id" text;--> statement-breakpoint
ALTER TABLE "google_calendar_connection" ADD COLUMN "blocks_calendar_name" text;--> statement-breakpoint
ALTER TABLE "google_calendar_connection" ADD CONSTRAINT "google_calendar_connection_blocks_calendar_is_whole" CHECK (("google_calendar_connection"."blocks_calendar_id" is null) = ("google_calendar_connection"."blocks_calendar_name" is null));--> statement-breakpoint
ALTER TABLE "google_calendar_connection" ADD CONSTRAINT "google_calendar_connection_blocks_calendar_id_is_nonblank" CHECK ("google_calendar_connection"."blocks_calendar_id" <> '');
