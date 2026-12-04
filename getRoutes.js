import { db } from 'sdk';
import { eq, desc } from 'sdk/db';
import { savedRoutes } from '../schema.js';

export default async function (_input, ctx) {
  return await db.select()
    .from(savedRoutes)
    .where(eq(savedRoutes.userId, ctx.initData.user.id))
    .orderBy(desc(savedRoutes.createdAt))
    .limit(50)
    .all();
}
