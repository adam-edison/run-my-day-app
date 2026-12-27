ALTER TABLE `catalog_tracks` ADD `genres` text DEFAULT '[]' NOT NULL;
--> statement-breakpoint
UPDATE `catalog_tracks` SET `genres` = json_array(`genre`) WHERE `genre` IS NOT NULL;
