CREATE TABLE "shop_collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"name_bn" text DEFAULT '' NOT NULL,
	"description_bn" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"show_in_nav" boolean DEFAULT true NOT NULL,
	"nav_label" text DEFAULT '' NOT NULL,
	"nav_order" integer DEFAULT 100 NOT NULL,
	"hero_image_url" text DEFAULT '' NOT NULL,
	"seo_title" text DEFAULT '' NOT NULL,
	"seo_description" text DEFAULT '' NOT NULL,
	"product_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shop_collections_slug_unique" UNIQUE("slug"),
	CONSTRAINT "shop_collections_status_check" CHECK ("status" IN ('draft', 'published'))
);
--> statement-breakpoint
CREATE INDEX "shop_collections_status_idx" ON "shop_collections" USING btree ("status");
--> statement-breakpoint
CREATE INDEX "shop_collections_nav_idx" ON "shop_collections" USING btree ("show_in_nav","nav_order");
