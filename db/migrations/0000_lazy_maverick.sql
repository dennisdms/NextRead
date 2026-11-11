CREATE TABLE `books` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`date_finished` text NOT NULL,
	`title` text NOT NULL,
	`author` text,
	`genre` text,
	`format` text NOT NULL
);
