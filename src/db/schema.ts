// Single schema entrypoint (CLAUDE.md convention). Better Auth tables are
// generated into auth-schema.ts by `@better-auth/cli generate` — regenerate
// there, never hand-edit. App tables are defined below in this file.
import { sql } from "drizzle-orm";
import { boolean, date, index, integer, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { organization, user } from "./auth-schema";

export * from "./auth-schema";

export const joinRequests = pgTable(
  "join_requests",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    groupId: text("group_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["pending", "approved", "denied"] }).notNull().default("pending"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    respondedAt: timestamp("responded_at"),
    respondedBy: text("responded_by").references(() => user.id),
  },
  (t) => [
    // one open request per user per group; denied users may request again
    uniqueIndex("join_requests_pending_unique")
      .on(t.groupId, t.userId)
      .where(sql`${t.status} = 'pending'`),
  ],
);

export const inviteCodes = pgTable("invite_codes", {
  groupId: text("group_id").primaryKey().references(() => organization.id, { onDelete: "cascade" }),
  code: text("code").notNull().unique(),
  rotatedAt: timestamp("rotated_at").notNull().defaultNow(),
});

// What a group is working through: a book, a series. A group keeps its people,
// recipes and invite link while its studies come and go.
export const studies = pgTable(
  "studies",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    groupId: text("group_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    createdBy: text("created_by").notNull().references(() => user.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    // Null means current.
    endedAt: timestamp("ended_at"),
  },
  (t) => [
    // At most one current study per group; none means "between studies".
    uniqueIndex("studies_one_current_per_group").on(t.groupId).where(sql`${t.endedAt} is null`),
    index("studies_by_group").on(t.groupId),
  ],
);

export const meetings = pgTable("meetings", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  groupId: text("group_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  // Null for a meeting outside any study: a social, a service night.
  studyId: text("study_id").references(() => studies.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  // Date-only: the group knows what time it meets. `mode: "string"` keeps this
  // a YYYY-MM-DD string end to end, which is exactly what <input type="date">
  // reads and writes — no timezone conversion anywhere.
  date: date("date", { mode: "string" }).notNull(),
  createdBy: text("created_by").notNull().references(() => user.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const recipes = pgTable("recipes", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  groupId: text("group_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdBy: text("created_by").notNull().references(() => user.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const recipeItems = pgTable("recipe_items", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  recipeId: text("recipe_id").notNull().references(() => recipes.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  // Zero-based index into the recipe's item list; rewritten wholesale on edit.
  position: integer("position").notNull(),
});

export const mealPlans = pgTable("meal_plans", {
  // One plan per meeting at most, so the meeting id *is* the key.
  meetingId: text("meeting_id").primaryKey().references(() => meetings.id, { onDelete: "cascade" }),
  // Null once the source recipe is deleted — the copied items still stand.
  recipeId: text("recipe_id").references(() => recipes.id, { onDelete: "set null" }),
  setBy: text("set_by").notNull().references(() => user.id),
  setAt: timestamp("set_at").notNull().defaultNow(),
});

export const mealPlanItems = pgTable("meal_plan_items", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  meetingId: text("meeting_id").notNull().references(() => mealPlans.meetingId, { onDelete: "cascade" }),
  label: text("label").notNull(),
  position: integer("position").notNull(),
  // Copies of recipe items vs. extras added to this week only.
  source: text("source", { enum: ["recipe", "adhoc"] }).notNull(),
  // Set for ad-hoc items (who added it); null for copied recipe items.
  addedBy: text("added_by").references(() => user.id),
});

export const itemClaims = pgTable("item_claims", {
  // The primary key IS the one-claimer-per-item guarantee: a second claim on
  // the same item is a duplicate-key error from Postgres, not a check the
  // application could race past.
  itemId: text("item_id").primaryKey().references(() => mealPlanItems.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  claimedAt: timestamp("claimed_at").notNull().defaultNow(),
});

export const prayerSessions = pgTable("prayer_sessions", {
  // One prayer wall per meeting, ever: after prayers are assigned it stays as
  // that night's record, so the meeting id *is* the key, as it is for
  // meal_plans. status "drawn" means prayers have been assigned (and drawn_by /
  // drawn_at record who and when); the names predate the wall and were kept to
  // avoid a rename migration.
  meetingId: text("meeting_id").primaryKey().references(() => meetings.id, { onDelete: "cascade" }),
  status: text("status", { enum: ["open", "drawn"] }).notNull().default("open"),
  // Whoever joined or wrote first: the wall starts itself on that first write.
  startedBy: text("started_by").notNull().references(() => user.id),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  drawnBy: text("drawn_by").references(() => user.id),
  drawnAt: timestamp("drawn_at"),
});

export const prayerParticipants = pgTable(
  "prayer_participants",
  {
    meetingId: text("meeting_id")
      .notNull()
      .references(() => prayerSessions.meetingId, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.meetingId, t.userId] })],
);

export const prayerRequests = pgTable(
  "prayer_requests",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    meetingId: text("meeting_id")
      .notNull()
      .references(() => prayerSessions.meetingId, { onDelete: "cascade" }),
    authorId: text("author_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    // Unused since the prayer wall (every request shows its author's name).
    // Dropped in a follow-up PR once this code is live: dropping it in the same
    // deploy would break the previous deployment while the migration runs.
    includeName: boolean("include_name").notNull().default(false),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  // One request per person per wall.
  (t) => [uniqueIndex("prayer_requests_one_per_author").on(t.meetingId, t.authorId)],
);

export const prayerAssignments = pgTable(
  "prayer_assignments",
  {
    // Each request is assigned to exactly one person…
    requestId: text("request_id")
      .primaryKey()
      .references(() => prayerRequests.id, { onDelete: "cascade" }),
    meetingId: text("meeting_id")
      .notNull()
      .references(() => prayerSessions.meetingId, { onDelete: "cascade" }),
    assigneeId: text("assignee_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  },
  // …and each person is assigned exactly one.
  (t) => [uniqueIndex("prayer_assignments_one_per_assignee").on(t.meetingId, t.assigneeId)],
);

// A private note belongs to its author, not to the meeting: it shows on its
// meeting while that exists, and outlives it — deleting a meeting must never
// cost anyone their notes (the owner's call; it departs from the parent
// spec's data model). So the note carries what it needs to stand alone: its
// own id, its group for scoping, and a snapshot of the meeting's title and
// date, refreshed on every save.
export const notes = pgTable(
  "notes",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    groupId: text("group_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    // Null once the meeting is deleted.
    meetingId: text("meeting_id").references(() => meetings.id, { onDelete: "set null" }),
    meetingTitle: text("meeting_title").notNull(),
    meetingDate: date("meeting_date", { mode: "string" }).notNull(),
    authorId: text("author_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    // Stored exactly as typed (line endings normalized by the action):
    // autosave fires mid-sentence, so trimming would eat what's being typed.
    body: text("body").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  // One note per member per live meeting. Postgres treats NULLs as distinct,
  // so any number of notes whose meetings were deleted coexist.
  (t) => [
    uniqueIndex("notes_one_per_author").on(t.meetingId, t.authorId),
    // Speeds up listMyNotes, which always filters by author then group.
    index("notes_by_author_group").on(t.authorId, t.groupId),
  ],
);

// One row per device that turned notifications on (Settings). Subscriptions
// belong to a user, not a group: one toggle covers every group they're in.
// `endpoint` is the push service's URL for the device and is unique, which is
// what makes re-subscribing the same device an upsert. Rows are deleted when
// a send comes back 404 or 410 (the app was removed or its data cleared).
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    // For the owner's debugging only (which device went stale); never shown.
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("push_subscriptions_by_user").on(t.userId)],
);
