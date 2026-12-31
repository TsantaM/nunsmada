CREATE TABLE `major_point_awards` (
	`id` text PRIMARY KEY NOT NULL,
	`tournament_id` text NOT NULL,
	`user_id` text NOT NULL,
	`year` integer NOT NULL,
	`rank` integer NOT NULL,
	`match_points` integer NOT NULL,
	`placement_bonus` integer NOT NULL,
	`total_points` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`tournament_id`) REFERENCES `tournaments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `major_point_awards_tournament_user_unique` ON `major_point_awards` (`tournament_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `major_point_awards_user_year_idx` ON `major_point_awards` (`user_id`,`year`);--> statement-breakpoint
CREATE TABLE `player_yearly_points` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`year` integer NOT NULL,
	`total_points` integer DEFAULT 0 NOT NULL,
	`majors_played` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `player_yearly_points_user_year_unique` ON `player_yearly_points` (`user_id`,`year`);--> statement-breakpoint
CREATE INDEX `player_yearly_points_year_total_idx` ON `player_yearly_points` (`year`,`total_points`);--> statement-breakpoint
ALTER TABLE `tournaments` ADD `is_major` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `tournaments` ADD `major_points_finalized_at` integer;