import { eq } from "drizzle-orm";
import * as schema from "@db/schema";
import type { InsertUser } from "@db/schema";
import type { Db } from "./connection";

export async function findUserByUnionId(db: Db, unionId: string) {
  const rows = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.unionId, unionId))
    .limit(1);
  return rows.at(0);
}

export async function upsertUser(
  db: Db,
  data: InsertUser,
  ownerUnionId?: string,
) {
  const values = { ...data };
  const updateSet: Partial<InsertUser> = {
    lastSignInAt: new Date(),
    ...data,
  };

  if (
    values.role === undefined &&
    values.unionId &&
    ownerUnionId &&
    values.unionId === ownerUnionId
  ) {
    values.role = "admin";
    updateSet.role = "admin";
  }

  await db
    .insert(schema.users)
    .values(values)
    .onConflictDoUpdate({ target: schema.users.unionId, set: updateSet });
}
