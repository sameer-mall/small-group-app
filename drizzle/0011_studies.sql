CREATE TABLE "studies" (
	"id" text PRIMARY KEY NOT NULL,
	"group_id" text NOT NULL,
	"title" text NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"ended_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "meetings" ADD COLUMN "study_id" text;--> statement-breakpoint
ALTER TABLE "studies" ADD CONSTRAINT "studies_group_id_organization_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "studies" ADD CONSTRAINT "studies_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "studies_one_current_per_group" ON "studies" USING btree ("group_id") WHERE "studies"."ended_at" is null;--> statement-breakpoint
CREATE INDEX "studies_by_group" ON "studies" USING btree ("group_id");--> statement-breakpoint
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_study_id_studies_id_fk" FOREIGN KEY ("study_id") REFERENCES "public"."studies"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
-- Existing meetings: each group that has any gets one current study, named
-- after the group, holding all of them.
INSERT INTO "studies" ("id", "group_id", "title", "created_by", "created_at")
SELECT gen_random_uuid()::text, o."id", o."name", first_meeting."created_by", first_meeting."created_at"
FROM "organization" o
CROSS JOIN LATERAL (
	SELECT m."created_by", m."created_at" FROM "meetings" m
	WHERE m."group_id" = o."id" ORDER BY m."created_at", m."id" LIMIT 1
) first_meeting;--> statement-breakpoint
UPDATE "meetings" m SET "study_id" = s."id" FROM "studies" s WHERE s."group_id" = m."group_id";
