ALTER TABLE "file_ops" DROP COLUMN "screenshot_key";--> statement-breakpoint
ALTER TABLE "file_ops" ADD COLUMN "screenshot_keys" jsonb;
