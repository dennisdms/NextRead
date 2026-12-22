-- Split each logged row into a book and a read of it. Rows with the same title
-- and author (ignoring case and surrounding spaces) become one book, kept under
-- the lowest id so genre colours, which go by book id, don't move.
CREATE TABLE `reads` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`book_id` integer NOT NULL,
	`date_finished` text NOT NULL,
	`format` text NOT NULL,
	FOREIGN KEY (`book_id`) REFERENCES `books`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `reads` (`book_id`, `date_finished`, `format`)
SELECT
	(SELECT min(b2.`id`) FROM `books` b2
	 WHERE lower(trim(b2.`title`)) = lower(trim(b.`title`))
	   AND lower(trim(coalesce(b2.`author`, ''))) = lower(trim(coalesce(b.`author`, '')))),
	b.`date_finished`,
	b.`format`
FROM `books` b
ORDER BY b.`id`;
--> statement-breakpoint
-- A merged book keeps the first genre it was given.
UPDATE `books` SET `genre` = (
	SELECT b2.`genre` FROM `books` b2
	WHERE lower(trim(b2.`title`)) = lower(trim(`books`.`title`))
	  AND lower(trim(coalesce(b2.`author`, ''))) = lower(trim(coalesce(`books`.`author`, '')))
	  AND b2.`genre` IS NOT NULL
	ORDER BY b2.`id` LIMIT 1
)
WHERE `genre` IS NULL;
--> statement-breakpoint
DELETE FROM `books` WHERE `id` NOT IN (SELECT `book_id` FROM `reads`);
--> statement-breakpoint
ALTER TABLE `books` DROP COLUMN `date_finished`;
--> statement-breakpoint
ALTER TABLE `books` DROP COLUMN `format`;
