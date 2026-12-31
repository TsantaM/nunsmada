CREATE TABLE `teams` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`name_normalized` text NOT NULL,
	`tag` text NOT NULL,
	`tag_normalized` text NOT NULL,
	`created_by` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `teams_slug_unique` ON `teams` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `teams_name_normalized_unique` ON `teams` (`name_normalized`);--> statement-breakpoint
CREATE UNIQUE INDEX `teams_tag_normalized_unique` ON `teams` (`tag_normalized`);--> statement-breakpoint
ALTER TABLE `user` ADD `team_id` text REFERENCES teams(id);--> statement-breakpoint
ALTER TABLE `user` ADD `team_tag` text;