CREATE TABLE `match_character_teams` (
	`id` text PRIMARY KEY NOT NULL,
	`match_id` text NOT NULL,
	`side` text NOT NULL,
	`team_order` integer NOT NULL,
	`character_ids` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`match_id`) REFERENCES `matches`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `match_character_teams_match_side_order_unique` ON `match_character_teams` (`match_id`,`side`,`team_order`);--> statement-breakpoint
CREATE INDEX `match_character_teams_match_id_idx` ON `match_character_teams` (`match_id`);