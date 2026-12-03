ALTER TABLE "orders" ADD COLUMN "courier_provider" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "courier_consignment_id" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "courier_tracking_code" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "courier_status" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "courier_assigned_at" timestamp with time zone;