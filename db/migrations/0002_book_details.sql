ALTER TABLE `books` ADD `isbn` text;
--> statement-breakpoint
ALTER TABLE `books` ADD `page_count` integer;
--> statement-breakpoint
ALTER TABLE `books` ADD `published_year` integer;
--> statement-breakpoint
ALTER TABLE `books` ADD `description` text;
--> statement-breakpoint
ALTER TABLE `books` ADD `open_library_key` text;
--> statement-breakpoint
CREATE TABLE `covers` (
	`book_id` integer PRIMARY KEY NOT NULL,
	`bytes` blob NOT NULL,
	`mime_type` text NOT NULL,
	FOREIGN KEY (`book_id`) REFERENCES `books`(`id`) ON UPDATE no action ON DELETE cascade
);
