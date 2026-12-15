ALTER TABLE "products" ADD COLUMN "is_landing_only" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
CREATE INDEX "products_landing_only_idx" ON "products" USING btree ("is_landing_only");
