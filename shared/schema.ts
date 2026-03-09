import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  balance: integer("balance").notNull().default(0), // in cents
  isAdmin: boolean("is_admin").notNull().default(false),
  isInfluencer: boolean("is_influencer").notNull().default(false),
});

export const deposits = pgTable("deposits", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  amount: integer("amount").notNull(), // in cents
  status: text("status").notNull().default("pending"), // pending, completed
  wooviChargeId: text("woovi_charge_id"),
  qrCode: text("qr_code"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const gameRounds = pgTable("game_rounds", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  betAmount: integer("bet_amount").notNull(), // in cents
  difficulty: text("difficulty").notNull(), // low, medium, high
  payout: integer("payout").notNull().default(0),
  status: text("status").notNull().default("playing"), // playing, finished
  createdAt: timestamp("created_at").defaultNow(),
});

export const platformStats = pgTable("platform_stats", {
  id: serial("id").primaryKey(),
  totalDeposits: integer("total_deposits").notNull().default(0),
  totalPayouts: integer("total_payouts").notNull().default(0),
  rewardPool: integer("reward_pool").notNull().default(0), // 60% of deposits
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertDepositSchema = createInsertSchema(deposits).pick({
  amount: true,
});

export const startGameSchema = z.object({
  betAmount: z.number().min(100), // Min R$1.00 (100 cents)
  difficulty: z.enum(["low", "medium", "high"]),
});

export const endGameSchema = z.object({
  roundId: z.number(),
  shipsHit: z.number(),
  hitJoker: z.boolean().default(false),
  lostToJoker: z.boolean().default(false),
});

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Deposit = typeof deposits.$inferSelect;
export type GameRound = typeof gameRounds.$inferSelect;
export type PlatformStats = typeof platformStats.$inferSelect;
