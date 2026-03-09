import {
  users, deposits, gameRounds, platformStats,
  type User, type InsertUser, type Deposit, type GameRound, type PlatformStats
} from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, balance: number): Promise<User>;
  updateUserAdmin(id: number, payload: { isAdmin?: boolean; isInfluencer?: boolean; balance?: number }): Promise<User>;
  getAllUsers(): Promise<User[]>;

  createDeposit(userId: number, amount: number, qrCode: string): Promise<Deposit>;
  getDeposits(userId: number): Promise<Deposit[]>;
  getDeposit(id: number): Promise<Deposit | undefined>;
  updateDepositStatus(id: number, status: string): Promise<Deposit>;

  createGameRound(userId: number, betAmount: number, difficulty: string): Promise<GameRound>;
  updateGameRound(id: number, payout: number, status: string): Promise<GameRound>;

  getPlatformStats(): Promise<PlatformStats>;
  updatePlatformStats(depositsToAdd: number, payoutsToAdd: number): Promise<PlatformStats>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: number, balance: number): Promise<User> {
    const [user] = await db.update(users).set({ balance }).where(eq(users.id, id)).returning();
    return user;
  }

  async updateUserAdmin(id: number, payload: { isAdmin?: boolean; isInfluencer?: boolean; balance?: number }): Promise<User> {
    const [user] = await db.update(users).set(payload).where(eq(users.id, id)).returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async createDeposit(userId: number, amount: number, qrCode: string): Promise<Deposit> {
    const [deposit] = await db.insert(deposits).values({ userId, amount, qrCode }).returning();
    return deposit;
  }

  async getDeposits(userId: number): Promise<Deposit[]> {
    return await db.select().from(deposits).where(eq(deposits.userId, userId));
  }

  async getDeposit(id: number): Promise<Deposit | undefined> {
    const [deposit] = await db.select().from(deposits).where(eq(deposits.id, id));
    return deposit;
  }

  async updateDepositStatus(id: number, status: string): Promise<Deposit> {
    const [deposit] = await db.update(deposits).set({ status }).where(eq(deposits.id, id)).returning();
    return deposit;
  }

  async createGameRound(userId: number, betAmount: number, difficulty: string): Promise<GameRound> {
    const [round] = await db.insert(gameRounds).values({ userId, betAmount, difficulty }).returning();
    return round;
  }

  async updateGameRound(id: number, payout: number, status: string): Promise<GameRound> {
    const [round] = await db.update(gameRounds).set({ payout, status }).where(eq(gameRounds.id, id)).returning();
    return round;
  }

  async getPlatformStats(): Promise<PlatformStats> {
    let [stats] = await db.select().from(platformStats);
    if (!stats) {
      [stats] = await db.insert(platformStats).values({ totalDeposits: 0, totalPayouts: 0, rewardPool: 0 }).returning();
    }
    return stats;
  }

  async updatePlatformStats(depositsToAdd: number, payoutsToAdd: number): Promise<PlatformStats> {
    const stats = await this.getPlatformStats();
    
    const newTotalDeposits = stats.totalDeposits + depositsToAdd;
    const newTotalPayouts = stats.totalPayouts + payoutsToAdd;
    const newRewardPool = Math.floor(newTotalDeposits * 0.6) - newTotalPayouts;

    const [updatedStats] = await db.update(platformStats)
      .set({ totalDeposits: newTotalDeposits, totalPayouts: newTotalPayouts, rewardPool: newRewardPool })
      .where(eq(platformStats.id, stats.id))
      .returning();
      
    return updatedStats;
  }
}

export const storage = new DatabaseStorage();
