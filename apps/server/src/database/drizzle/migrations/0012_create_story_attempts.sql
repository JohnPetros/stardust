CREATE TABLE "story_attempts" (
	"id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"star_id" uuid NOT NULL,
	"continuation_position" integer DEFAULT 0 NOT NULL,
	"lives_count" integer DEFAULT 10 NOT NULL,
	"approved_answers" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"incorrect_question_positions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "story_attempts_pkey" PRIMARY KEY("id"),
	CONSTRAINT "story_attempts_user_id_star_id_key" UNIQUE("user_id","star_id"),
	CONSTRAINT "story_attempts_continuation_position_check" CHECK (continuation_position >= 0),
	CONSTRAINT "story_attempts_lives_count_check" CHECK (lives_count BETWEEN 0 AND 10)
);
--> statement-breakpoint
ALTER TABLE "story_attempts" ADD CONSTRAINT "story_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_attempts" ADD CONSTRAINT "story_attempts_star_id_fkey" FOREIGN KEY ("star_id") REFERENCES "public"."stars"("id") ON DELETE cascade ON UPDATE no action;