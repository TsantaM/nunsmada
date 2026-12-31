ALTER TABLE `tournaments` ADD `grand_final_reset` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `tournaments` ADD `unlimited_participants` integer DEFAULT false NOT NULL;