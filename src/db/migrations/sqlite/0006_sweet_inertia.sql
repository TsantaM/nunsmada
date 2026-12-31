PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_matches` (
	`id` text PRIMARY KEY NOT NULL,
	`tournament_id` text NOT NULL,
	`bracket_side` text NOT NULL,
	`round` integer NOT NULL,
	`match_number` integer NOT NULL,
	`player1_id` text,
	`player2_id` text,
	`slot1_bye` integer DEFAULT false NOT NULL,
	`slot2_bye` integer DEFAULT false NOT NULL,
	`winner_id` text,
	`score1` integer,
	`score2` integer,
	`best_of` integer DEFAULT 3 NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`next_match_id` text,
	`next_slot` integer,
	`loser_next_match_id` text,
	`loser_next_slot` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`tournament_id`) REFERENCES `tournaments`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_matches`("id", "tournament_id", "bracket_side", "round", "match_number", "player1_id", "player2_id", "slot1_bye", "slot2_bye", "winner_id", "score1", "score2", "best_of", "status", "next_match_id", "next_slot", "loser_next_match_id", "loser_next_slot", "created_at", "updated_at") SELECT "id", "tournament_id", "bracket_side", "round", "match_number", "player1_id", "player2_id", "slot1_bye", "slot2_bye", "winner_id", "score1", "score2", "best_of", "status", "next_match_id", "next_slot", "loser_next_match_id", "loser_next_slot", "created_at", "updated_at" FROM `matches`;--> statement-breakpoint
DROP TABLE `matches`;--> statement-breakpoint
ALTER TABLE `__new_matches` RENAME TO `matches`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `matches_tournament_side_round_number_unique` ON `matches` (`tournament_id`,`bracket_side`,`round`,`match_number`);--> statement-breakpoint
CREATE INDEX `matches_tournament_id_idx` ON `matches` (`tournament_id`);--> statement-breakpoint
CREATE TABLE `__new_tournament_participants` (
	`id` text PRIMARY KEY NOT NULL,
	`tournament_id` text NOT NULL,
	`user_id` text,
	`guest_name` text,
	`platform` text NOT NULL,
	`seed` integer,
	`checked_in` integer DEFAULT false NOT NULL,
	`registered_at` integer NOT NULL,
	FOREIGN KEY (`tournament_id`) REFERENCES `tournaments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_tournament_participants`("id", "tournament_id", "user_id", "guest_name", "platform", "seed", "checked_in", "registered_at") SELECT "id", "tournament_id", "user_id", NULL, "platform", "seed", "checked_in", "registered_at" FROM `tournament_participants`;--> statement-breakpoint
DROP TABLE `tournament_participants`;--> statement-breakpoint
ALTER TABLE `__new_tournament_participants` RENAME TO `tournament_participants`;--> statement-breakpoint
CREATE UNIQUE INDEX `tournament_participants_tournament_user_unique` ON `tournament_participants` (`tournament_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `tournament_participants_tournament_seed_idx` ON `tournament_participants` (`tournament_id`,`seed`);--> statement-breakpoint
ALTER TABLE `tournaments` ADD `custom_bracket` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `tournaments` ADD `custom_bracket_slots` text;