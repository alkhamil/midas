ALTER TABLE "file_ops" ADD COLUMN "created" jsonb;--> statement-breakpoint
ALTER TABLE "file_ops" ADD COLUMN "saved" boolean;--> statement-breakpoint
ALTER TABLE "file_ops" ADD COLUMN "screenshot_key" text;
