import { sql } from "drizzle-orm";
import {
  sqliteTable,
  text,
  integer,
  index,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  unionId: text("unionId").notNull().unique(),
  name: text("name"),
  email: text("email"),
  avatar: text("avatar"),
  role: text("role", { enum: ["user", "admin"] }).default("user").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" })
    .default(sql`(unixepoch())`)
    .notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" })
    .default(sql`(unixepoch())`)
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: integer("lastSignInAt", { mode: "timestamp" })
    .default(sql`(unixepoch())`)
    .notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ── Snapshot product tables ──────────────────────────────────────────

export const profiles = sqliteTable(
  "profiles",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    handle: text("handle").notNull(),
    displayName: text("displayName"),
    bio: text("bio"),
    ownerId: integer("ownerId"),
    visibility: text("visibility", { enum: ["public", "unlisted"] })
      .default("public")
      .notNull(),
    createdAt: integer("createdAt", { mode: "timestamp" })
      .default(sql`(unixepoch())`)
      .notNull(),
    updatedAt: integer("updatedAt", { mode: "timestamp" })
      .default(sql`(unixepoch())`)
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [uniqueIndex("handle_idx").on(t.handle), index("owner_idx").on(t.ownerId)],
);

export const snapshots = sqliteTable(
  "snapshots",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    profileId: integer("profileId").notNull(),
    snapshotNumber: integer("snapshotNumber").notNull(),
    contentHash: text("contentHash").notNull(),
    tweetCount: integer("tweetCount").notNull(),
    source: text("source", { enum: ["export", "manual", "x-api"] }).notNull(),
    note: text("note"),
    createdAt: integer("createdAt", { mode: "timestamp" })
      .default(sql`(unixepoch())`)
      .notNull(),
  },
  (t) => [index("profile_idx").on(t.profileId)],
);

export const tweets = sqliteTable(
  "tweets",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    profileId: integer("profileId").notNull(),
    snapshotId: integer("snapshotId").notNull(),
    tweetId: text("tweetId"),
    text: text("text").notNull(),
    tweetedAt: integer("tweetedAt", { mode: "timestamp" }),
    likeCount: integer("likeCount").default(0).notNull(),
    retweetCount: integer("retweetCount").default(0).notNull(),
    replyCount: integer("replyCount").default(0).notNull(),
    sortIndex: integer("sortIndex").default(0).notNull(),
  },
  (t) => [index("snapshot_idx").on(t.snapshotId), index("profile_t_idx").on(t.profileId)],
);

export const xTokens = sqliteTable(
  "x_tokens",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("userId")
      .notNull()
      .references(() => users.id),
    accessToken: text("accessToken").notNull(),
    refreshToken: text("refreshToken"),
    expiresAt: integer("expiresAt").notNull(), // unix epoch seconds
    scope: text("scope"),
    createdAt: integer("createdAt", { mode: "timestamp" })
      .default(sql`(unixepoch())`)
      .notNull(),
    updatedAt: integer("updatedAt", { mode: "timestamp" })
      .default(sql`(unixepoch())`)
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [uniqueIndex("x_tokens_user_idx").on(t.userId)],
);

export type Profile = typeof profiles.$inferSelect;
export type Snapshot = typeof snapshots.$inferSelect;
export type Tweet = typeof tweets.$inferSelect;
export type XToken = typeof xTokens.$inferSelect;
