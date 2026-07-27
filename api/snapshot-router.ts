import { z } from "zod";
import { createRouter, publicQuery, authedQuery } from "./middleware";
import {
  findProfileByHandle,
  listPublicProfiles,
  listSnapshotsForProfile,
  latestSnapshot,
  tweetsForSnapshot,
  mintSnapshot,
  stats,
} from "./queries/snapshots";
import { syncSnapshotFromX } from "./lib/xapi";

const tweetInput = z.object({
  tweetId: z.string().max(40).optional(),
  text: z.string().min(1).max(10000),
  tweetedAt: z.coerce.date().optional(),
  likeCount: z.number().int().min(0).optional(),
  retweetCount: z.number().int().min(0).optional(),
  replyCount: z.number().int().min(0).optional(),
});

export const snapshotRouter = createRouter({
  stats: publicQuery.query(({ ctx }) => stats(ctx.db)),

  explore: publicQuery
    .input(
      z.object({
        search: z.string().max(60).optional(),
        sort: z.enum(["recent", "tweets", "handle"]).optional(),
        limit: z.number().int().min(1).max(200).optional(),
      }),
    )
    .query(({ input, ctx }) => listPublicProfiles(ctx.db, input)),

  profileByHandle: publicQuery
    .input(z.object({ handle: z.string().min(1).max(50) }))
    .query(async ({ input, ctx }) => {
      const profile = await findProfileByHandle(ctx.db, input.handle);
      if (!profile) return null;
      const snapshot = await latestSnapshot(ctx.db, profile.id);
      const tweets = snapshot ? await tweetsForSnapshot(ctx.db, snapshot.id) : [];
      const snapshots = await listSnapshotsForProfile(ctx.db, profile.id);
      return { profile, snapshot, tweets, snapshots };
    }),

  mint: authedQuery
    .input(
      z.object({
        handle: z
          .string()
          .min(1)
          .max(50)
          .regex(/^@?[A-Za-z0-9_]+$/),
        displayName: z.string().max(100).optional(),
        bio: z.string().max(2000).optional(),
        source: z.enum(["export", "manual", "x-api"]),
        note: z.string().max(255).optional(),
        tweets: z.array(tweetInput).max(50000),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      return mintSnapshot(ctx.env.DB, { ...input, ownerId: ctx.user?.id });
    }),

  /** Re-sync the signed-in user's timeline from X and mint a new snapshot. */
  syncFromX: authedQuery.mutation(async ({ ctx }) => {
    const result = await syncSnapshotFromX(ctx.env.DB, ctx.user.id, ctx.env);
    return {
      synced: result.synced,
      tweetCount: result.tweetCount,
      snapshotNumber: result.snapshotNumber,
      handle: result.handle,
      error: result.error,
    };
  }),
});
