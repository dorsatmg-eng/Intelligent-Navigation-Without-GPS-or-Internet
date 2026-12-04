import { db } from 'sdk';
import { savedRoutes } from '../schema.js';

export default async function (input, ctx) {
  const userId = ctx.initData.user.id;
  const startLabel = String(input?.startLabel ?? '').slice(0, 160);
  const endLabel = String(input?.endLabel ?? '').slice(0, 160);
  const mode = input?.mode === 'pedestrian' ? 'pedestrian' : 'auto';
  const distanceMeters = Math.round(Number(input?.distanceMeters));
  if (!startLabel || !endLabel || !Number.isFinite(distanceMeters) || distanceMeters < 0 || distanceMeters > 1000000) {
    throw new Error('Invalid route payload');
  }
  await db.insert(savedRoutes).values({
    userId, startLabel, endLabel, mode, distanceMeters, createdAt: Math.floor(Date.now() / 1000)
  }).run();
  return { ok: true };
}
