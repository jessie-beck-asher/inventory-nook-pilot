CREATE TABLE "square_connection" (
	"store_id" integer PRIMARY KEY NOT NULL,
	"merchant_id" text NOT NULL,
	"access_token" text NOT NULL,
	"refresh_token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "square_connection" ADD CONSTRAINT "square_connection_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;