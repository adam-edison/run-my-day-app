CREATE TABLE "invitation_code" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"code" text NOT NULL,
	"is_valid" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invitation_code_fits_in_a_link" CHECK ("code" ~ '^[A-Za-z0-9-]+$')
);
--> statement-breakpoint
ALTER TABLE "invitation_code" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "invitation_code_id" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "invitation_code_ignores_capital_letters" ON "invitation_code" (lower("code"));--> statement-breakpoint
CREATE INDEX "user_invitation_code_id_index" ON "user" ("invitation_code_id");--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_invitation_code_id_invitation_code_id_fkey" FOREIGN KEY ("invitation_code_id") REFERENCES "invitation_code"("id");--> statement-breakpoint
DO $$
BEGIN
	EXECUTE format('GRANT SELECT ON TABLE "invitation_code" TO %I', current_setting('migration.auth_role'));
END
$$;
