PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_outbox_entry` (
	`sequence` integer PRIMARY KEY AUTOINCREMENT,
	`id` text NOT NULL UNIQUE,
	`change` text NOT NULL,
	`refusal` text
);
--> statement-breakpoint
INSERT INTO `__new_outbox_entry`(`sequence`, `id`, `change`, `refusal`) SELECT `sequence`, `id`, `change`, `refusal` FROM `outbox_entry`;--> statement-breakpoint
DROP TABLE `outbox_entry`;--> statement-breakpoint
ALTER TABLE `__new_outbox_entry` RENAME TO `outbox_entry`;--> statement-breakpoint
PRAGMA foreign_keys=ON;