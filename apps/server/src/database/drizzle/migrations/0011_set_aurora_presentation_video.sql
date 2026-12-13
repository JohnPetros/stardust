-- Custom data migration: points Aurora at its definitive presentation video. Every other planet keeps the
-- provisional default added by 0010. Applied under the migration runner transaction.
--
-- Inverse SQL (documentation only; executed by scripts/tests/catalog-videos-migration.integration.test.mjs
-- inside a rolled back transaction).
-- inverse> UPDATE "public"."planets" SET "presentation_video" = 'planet-provisional-presentation.mp4' WHERE "id" = '8f63bbe8-1a61-5e02-8203-02b2cced2c0e';

--> statement-breakpoint
UPDATE "public"."planets" SET "presentation_video" = 'planet-aurora-presentation.mp4' WHERE "id" = '8f63bbe8-1a61-5e02-8203-02b2cced2c0e';
