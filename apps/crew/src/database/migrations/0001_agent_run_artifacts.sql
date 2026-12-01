CREATE TYPE "crew"."agent_run_artifact_kind" AS ENUM('screenshot', 'trace');--> statement-breakpoint
CREATE TABLE "crew"."agent_run_artifacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"kind" "crew"."agent_run_artifact_kind" NOT NULL,
	"content_type" text NOT NULL,
	"bytes" integer NOT NULL,
	"sha256" text NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_run_artifacts_content_type_check" CHECK ("crew"."agent_run_artifacts"."content_type" in ('image/png', 'image/jpeg', 'application/zip')),
	CONSTRAINT "agent_run_artifacts_bytes_check" CHECK ("crew"."agent_run_artifacts"."bytes" > 0 and "crew"."agent_run_artifacts"."bytes" <= 20971520)
);
--> statement-breakpoint
ALTER TABLE "crew"."agent_run_artifacts" ADD CONSTRAINT "agent_run_artifacts_run_id_agent_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "crew"."agent_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agent_run_artifacts_run_id_idx" ON "crew"."agent_run_artifacts" USING btree ("run_id");--> statement-breakpoint
CREATE INDEX "agent_run_artifacts_created_at_idx" ON "crew"."agent_run_artifacts" USING btree ("created_at");