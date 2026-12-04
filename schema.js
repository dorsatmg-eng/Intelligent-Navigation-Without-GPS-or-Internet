import { table, integer, text } from 'sdk/db';

export const savedRoutes = table('saved_routes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull(),
  startLabel: text('start_label').notNull(),
  endLabel: text('end_label').notNull(),
  mode: text('mode').notNull(),
  distanceMeters: integer('distance_meters').notNull(),
  createdAt: integer('created_at').notNull()
});
