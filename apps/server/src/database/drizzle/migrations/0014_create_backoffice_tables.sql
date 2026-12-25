CREATE TABLE "backoffice_sessions" (
	"id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"code_hash" text NOT NULL,
	"user_id" varchar NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "backoffice_sessions_pkey" PRIMARY KEY("id"),
	CONSTRAINT "backoffice_sessions_code_hash_key" UNIQUE("code_hash")
);
--> statement-breakpoint
CREATE TABLE "backoffice_applied_plans" (
	"id" uuid NOT NULL,
	"account_id" varchar NOT NULL,
	"operation" jsonb NOT NULL,
	"applied_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "backoffice_applied_plans_pkey" PRIMARY KEY("id")
);
--> statement-breakpoint
ALTER TABLE "backoffice_sessions" ADD CONSTRAINT "backoffice_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "backoffice_sessions_user_id_idx" ON "backoffice_sessions" USING btree ("user_id");