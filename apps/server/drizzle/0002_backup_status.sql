CREATE TABLE "backup_status" (
	"id" smallint PRIMARY KEY DEFAULT 1 NOT NULL,
	"backed_up_at" timestamp with time zone NOT NULL,
	CONSTRAINT "backup_status_one_row" CHECK ("backup_status"."id" = 1)
);

--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format(
		'GRANT SELECT ON TABLE "backup_status" TO %I',
		current_setting('migration.app_role')
	);
END
$$;
