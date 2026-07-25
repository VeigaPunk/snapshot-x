import { and, desc, eq, like, sql } from "drizzle-orm";
import * as schema from "@db/schema";
import { getDb } from "./connection";

export async function findProfileByHandle(handle: string) {
  const rows = await getDb()
    .select()
    .from(schema.profiles)
    .where(eq(schema.profiles.handle, handle.toLowerCase()))
    .limit(1);
  return rows.at(0);
}

export async function listPublicProfiles(opts: {
  search?: string;
  sort?: "recent" | "tweets" | "handle";
  limit?: number;
}) {
  const db = getDb();
  const latestCounts = db
    .select({
      profileId: schema.tweets.profileId,
      tweetTotal: sql<number>`count(*)`.as("tweetTotal"),
    })
    .from(schema.tweets)
    .groupBy(schema.tweets.profileId)
    .as("latestCounts");

  const conditions = [eq(schema.profiles.visibility, "public")];
  if (opts.search) {
    conditions.push(like(schema.profiles.handle, `%${opts.search.toLowerCase()}%`));
  }

  const orderBy =
    opts.sort === "handle"
      ? [schema.profiles.handle]
      : opts.sort === "tweets"
        ? [desc(latestCounts.tweetTotal)]
        : [desc(schema.profiles.updatedAt)];

  return db
    .select({
      id: schema.profiles.id,
      handle: schema.profiles.handle,
      displayName: schema.profiles.displayName,
      bio: schema.profiles.bio,
      updatedAt: schema.profiles.updatedAt,
      tweetTotal: latestCounts.tweetTotal,
    })
    .from(schema.profiles)
    .leftJoin(latestCounts, eq(latestCounts.profileId, schema.profiles.id))
    .where(and(...conditions))
    .orderBy(...orderBy)
    .limit(opts.limit ?? 100);
}

export async function listSnapshotsForProfile(profileId: number) {
  return getDb()
    .select()
    .from(schema.snapshots)
    .where(eq(schema.snapshots.profileId, profileId))
    .orderBy(desc(schema.snapshots.snapshotNumber));
}

export async function latestSnapshot(profileId: number) {
  const rows = await getDb()
    .select()
    .from(schema.snapshots)
    .where(eq(schema.snapshots.profileId, profileId))
    .orderBy(desc(schema.snapshots.snapshotNumber))
    .limit(1);
  return rows.at(0);
}

export async function tweetsForSnapshot(snapshotId: number) {
  return getDb()
    .select()
    .from(schema.tweets)
    .where(eq(schema.tweets.snapshotId, snapshotId))
    .orderBy(schema.tweets.sortIndex);
}

export async function mintSnapshot(input: {
  handle: string;
  displayName?: string;
  bio?: string;
  ownerId?: number;
  source: "export" | "manual";
  note?: string;
  tweets: Array<{
    tweetId?: string;
    text: string;
    tweetedAt?: Date;
    likeCount?: number;
    retweetCount?: number;
    replyCount?: number;
  }>;
}) {
  const db = getDb();
  const handle = input.handle.toLowerCase().replace(/^@/, "");

  // upsert profile
  let profile = await findProfileByHandle(handle);
  if (!profile) {
    const res = await db.insert(schema.profiles).values({
      handle,
      displayName: input.displayName,
      bio: input.bio,
      ownerId: input.ownerId,
    });
    profile = await findProfileByHandle(handle);
    void res;
  } else if (input.ownerId && !profile.ownerId) {
    await db
      .update(schema.profiles)
      .set({ ownerId: input.ownerId })
      .where(eq(schema.profiles.id, profile.id));
  }
  if (!profile) throw new Error("profile creation failed");

  const prev = await latestSnapshot(profile.id);
  const snapshotNumber = (prev?.snapshotNumber ?? 0) + 1;

  // content hash over tweet texts + timestamps
  const crypto = await import("node:crypto");
  const hash = crypto.createHash("sha256");
  for (const t of input.tweets) {
    hash.update(t.text);
    hash.update("|");
    hash.update(t.tweetedAt?.toISOString() ?? "");
    hash.update("\n");
  }
  const contentHash = hash.digest("hex");

  const inserted = await db.insert(schema.snapshots).values({
    profileId: profile.id,
    snapshotNumber,
    contentHash,
    tweetCount: input.tweets.length,
    source: input.source,
    note: input.note,
  });
  const snapshotId = Number((inserted as unknown as [{ insertId: number }])[0].insertId);

  if (input.tweets.length > 0) {
    const CHUNK = 500;
    for (let i = 0; i < input.tweets.length; i += CHUNK) {
      await db.insert(schema.tweets).values(
        input.tweets.slice(i, i + CHUNK).map((t, j) => ({
          profileId: profile!.id,
          snapshotId,
          tweetId: t.tweetId,
          text: t.text,
          tweetedAt: t.tweetedAt,
          likeCount: t.likeCount ?? 0,
          retweetCount: t.retweetCount ?? 0,
          replyCount: t.replyCount ?? 0,
          sortIndex: i + j,
        })),
      );
    }
  }

  return { profile, snapshotId, snapshotNumber, contentHash };
}

export async function stats() {
  const db = getDb();
  const [{ profileCount }] = await db
    .select({ profileCount: sql<number>`count(*)` })
    .from(schema.profiles);
  const [{ tweetCount }] = await db
    .select({ tweetCount: sql<number>`count(*)` })
    .from(schema.tweets);
  const [{ snapshotCount }] = await db
    .select({ snapshotCount: sql<number>`count(*)` })
    .from(schema.snapshots);
  return { profileCount, tweetCount, snapshotCount };
}
