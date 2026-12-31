CREATE TABLE `matches` (
	`id` text PRIMARY KEY NOT NULL,
	`tournament_id` text NOT NULL,
	`bracket_side` text NOT NULL,
	`round` integer NOT NULL,
	`match_number` integer NOT NULL,
	`player1_id` text,
	`player2_id` text,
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
	FOREIGN KEY (`tournament_id`) REFERENCES `tournaments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player1_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`player2_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`winner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `matches_tournament_side_round_number_unique` ON `matches` (`tournament_id`,`bracket_side`,`round`,`match_number`);--> statement-breakpoint
CREATE INDEX `matches_tournament_id_idx` ON `matches` (`tournament_id`);--> statement-breakpoint
ALTER TABLE `tournaments` ADD `finals_best_of` integer DEFAULT 5 NOT NULL;