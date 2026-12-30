CREATE TABLE "book_index" (
	"store_id" integer NOT NULL,
	"square_item_id" text NOT NULL,
	"square_variation_id" text NOT NULL,
	"title" text NOT NULL,
	"author" text,
	"isbn" text NOT NULL,
	"sku" text,
	"price_cents" integer,
	"stock" integer,
	"cover_url" text,
	"square_version" bigint NOT NULL,
	CONSTRAINT "book_index_store_id_square_item_id_pk" PRIMARY KEY("store_id","square_item_id")
);
--> statement-breakpoint
ALTER TABLE "book_index" ADD CONSTRAINT "book_index_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;