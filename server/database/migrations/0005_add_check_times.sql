ALTER TABLE "square_connection" ADD COLUMN "items_checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "square_connection" ADD COLUMN "stock_checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "book_index" DROP COLUMN "square_version";