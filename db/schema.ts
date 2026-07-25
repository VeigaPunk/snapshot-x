import {
  mysqlTable,
  mysqlEnum,
  serial,
  varchar,
  text,
  timestamp,
  bigint,
  int,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// TODO: Add your tables here. See docs/Database.md for schema examples and patterns.
//
// Example:
// export const posts = mysqlTable("posts", {
//   id: serial("id").primaryKey(),
//   title: varchar("title", { length: 255 }).notNull(),
//   content: text("content"),
//   createdAt: timestamp("created_at").notNull().defaultNow(),
// });
//
// Note: FK columns referencing a serial() PK must use:
//   bigint("columnName", { mode: "number", unsigned: true }).notNull()

// ── Snapshot product tables ──────────────────────────────────────────

export const profiles = mysqlTable(
  "profiles",
  {
    id: serial("id").primaryKey(),
    handle: varchar("handle", { length: 50 }).notNull(),
    displayName: varchar("displayName", { length: 100 }),
    bio: text("bio"),
    ownerId: bigint("ownerId", { mode: "number", unsigned: true }),
    visibility: mysqlEnum("visibility", ["public", "unlisted"])
      .default("public")
      .notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [uniqueIndex("handle_idx").on(t.handle), index("owner_idx").on(t.ownerId)],
);

export const snapshots = mysqlTable(
  "snapshots",
  {
    id: serial("id").primaryKey(),
    profileId: bigint("profileId", { mode: "number", unsigned: true }).notNull(),
    snapshotNumber: int("snapshotNumber").notNull(),
    contentHash: varchar("contentHash", { length: 64 }).notNull(),
    tweetCount: int("tweetCount").notNull(),
    source: mysqlEnum("source", ["export", "manual"]).notNull(),
    note: varchar("note", { length: 255 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => [index("profile_idx").on(t.profileId)],
);

export const tweets = mysqlTable(
  "tweets",
  {
    id: serial("id").primaryKey(),
    profileId: bigint("profileId", { mode: "number", unsigned: true }).notNull(),
    snapshotId: bigint("snapshotId", { mode: "number", unsigned: true }).notNull(),
    tweetId: varchar("tweetId", { length: 40 }),
    text: text("text").notNull(),
    tweetedAt: timestamp("tweetedAt"),
    likeCount: int("likeCount").default(0).notNull(),
    retweetCount: int("retweetCount").default(0).notNull(),
    replyCount: int("replyCount").default(0).notNull(),
    sortIndex: int("sortIndex").default(0).notNull(),
  },
  (t) => [index("snapshot_idx").on(t.snapshotId), index("profile_t_idx").on(t.profileId)],
);

export type Profile = typeof profiles.$inferSelect;
export type Snapshot = typeof snapshots.$inferSelect;
export type Tweet = typeof tweets.$inferSelect;
