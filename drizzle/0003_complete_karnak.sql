ALTER TABLE "products" ADD COLUMN "is_new_arrival" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "is_featured" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "show_in_hero" boolean DEFAULT true NOT NULL;