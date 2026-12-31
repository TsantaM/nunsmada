CREATE TABLE `tournament_participants` (
	`id` text PRIMARY KEY NOT NULL,
	`tournament_id` text NOT NULL,
	`user_id` text NOT NULL,
	`platform` text NOT NULL,
	`seed` integer,
	`checked_in` integer DEFAULT false NOT NULL,
	`registered_at` integer NOT NULL,
	FOREIGN KEY (`tournament_id`) REFERENCES `tournaments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tournament_participants_tournament_user_unique` ON `tournament_participants` (`tournament_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `tournament_participants_tournament_seed_idx` ON `tournament_participants` (`tournament_id`,`seed`);--> statement-breakpoint
CREATE TABLE `tournaments` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`rules` text,
	`game` text DEFAULT 'Naruto x Boruto: Ultimate Ninja Storm Connections' NOT NULL,
	`format` text DEFAULT 'single_elimination' NOT NULL,
	`best_of` integer DEFAULT 3 NOT NULL,
	`max_participants` integer DEFAULT 16 NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`platform` text DEFAULT 'all' NOT NULL,
	`start_date` integer NOT NULL,
	`registration_closes_at` integer,
	`organizer_id` text NOT NULL,
	`bracket_generated_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`organizer_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tournaments_slug_unique` ON `tournaments` (`slug`);--> statement-breakpoint
CREATE INDEX `tournaments_status_start_date_idx` ON `tournaments` (`status`,`start_date`);--> statement-breakpoint
CREATE INDEX `tournaments_organizer_id_idx` ON `tournaments` (`organizer_id`);