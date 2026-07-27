CREATE TABLE `profiles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`handle` text NOT NULL,
	`displayName` text,
	`bio` text,
	`ownerId` integer,
	`visibility` text DEFAULT 'public' NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `handle_idx` ON `profiles` (`handle`);--> statement-breakpoint
CREATE INDEX `owner_idx` ON `profiles` (`ownerId`);--> statement-breakpoint
CREATE TABLE `snapshots` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`profileId` integer NOT NULL,
	`snapshotNumber` integer NOT NULL,
	`contentHash` text NOT NULL,
	`tweetCount` integer NOT NULL,
	`source` text NOT NULL,
	`note` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `profile_idx` ON `snapshots` (`profileId`);--> statement-breakpoint
CREATE TABLE `tweets` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`profileId` integer NOT NULL,
	`snapshotId` integer NOT NULL,
	`tweetId` text,
	`text` text NOT NULL,
	`tweetedAt` integer,
	`likeCount` integer DEFAULT 0 NOT NULL,
	`retweetCount` integer DEFAULT 0 NOT NULL,
	`replyCount` integer DEFAULT 0 NOT NULL,
	`sortIndex` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `snapshot_idx` ON `tweets` (`snapshotId`);--> statement-breakpoint
CREATE INDEX `profile_t_idx` ON `tweets` (`profileId`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`unionId` text NOT NULL,
	`name` text,
	`email` text,
	`avatar` text,
	`role` text DEFAULT 'user' NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
	`lastSignInAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_unionId_unique` ON `users` (`unionId`);