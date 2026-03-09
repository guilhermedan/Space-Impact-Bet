import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import session from "express-session";
import MemoryStore from "memorystore";
import { randomUUID } from "crypto";

const SessionStore = MemoryStore(session);

declare module 'express-session' {
  interface SessionData {
    userId: number;
  }
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  storage.getUser(req.session.userId).then((user) => {
    if (!user || !user.isAdmin) {
      return res.status(401).json({ message: "Unauthorized: Admins only" });
    }
    next();
  });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "space-impact-secret",
      resave: false,
      saveUninitialized: false,
      cookie: { maxAge: 86400000 },
      store: new SessionStore({ checkPeriod: 86400000 }),
    })
  );

  // === AUTH ===
  app.post(api.auth.register.path, async (req, res) => {
    try {
      const input = api.auth.register.input.parse(req.body);
      const existing = await storage.getUserByUsername(input.username);
      if (existing) {
        return res.status(400).json({ message: "Username already exists" });
      }
      const user = await storage.createUser(input);
      req.session.userId = user.id;
      res.status(201).json(user);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.post(api.auth.login.path, async (req, res) => {
    try {
      const input = api.auth.login.input.parse(req.body);
      const user = await storage.getUserByUsername(input.username);
      if (!user || user.password !== input.password) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      req.session.userId = user.id;
      res.status(200).json(user);
    } catch (err) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.session.destroy(() => {
      res.status(200).json({ message: "Logged out" });
    });
  });

  app.get(api.auth.me.path, requireAuth, async (req, res) => {
    const user = await storage.getUser(req.session.userId!);
    if (!user) return res.status(401).json({ message: "Unauthorized" });
    res.status(200).json(user);
  });

  // === DEPOSITS ===
  app.post(api.deposits.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.deposits.create.input.parse(req.body);
      // Generate a fake QR code payload for PIX
      const qrCode = `00020101021126580014br.gov.bcb.pix0136${randomUUID()}5204000053039865405${input.amount}5802BR5913${randomUUID()}6009SAO PAULO62070503***6304${randomUUID()}6804${Math.floor(Math.random()*10000)}`;
      const deposit = await storage.createDeposit(req.session.userId!, input.amount, qrCode);
      res.status(201).json(deposit);
    } catch (err) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  app.get(api.deposits.list.path, requireAuth, async (req, res) => {
    const deposits = await storage.getDeposits(req.session.userId!);
    res.status(200).json(deposits);
  });

  app.post(api.deposits.simulatePayment.path, requireAuth, async (req, res) => {
    const depositId = Number(req.params.id);
    const deposit = await storage.getDeposit(depositId);
    if (!deposit || deposit.userId !== req.session.userId!) {
      return res.status(404).json({ message: "Deposit not found" });
    }
    if (deposit.status === "completed") {
      return res.status(400).json({ message: "Already completed" });
    }
    
    const updated = await storage.updateDepositStatus(depositId, "completed");
    
    // Add balance to user
    const user = await storage.getUser(deposit.userId);
    if (user) {
      await storage.updateUser(user.id, user.balance + deposit.amount);
    }

    // Update platform stats
    await storage.updatePlatformStats(deposit.amount, 0);

    res.status(200).json(updated);
  });

  // === GAME ===
  app.post(api.game.start.path, requireAuth, async (req, res) => {
    try {
      const input = api.game.start.input.parse(req.body);
      const user = await storage.getUser(req.session.userId!);
      
      if (!user || user.balance < input.betAmount) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      // Deduct bet amount
      await storage.updateUser(user.id, user.balance - input.betAmount);

      const round = await storage.createGameRound(user.id, input.betAmount, input.difficulty);
      res.status(200).json(round);
    } catch (err) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  app.post(api.game.end.path, requireAuth, async (req, res) => {
    try {
      const input = api.game.end.input.parse(req.body);
      const round = await storage.getGameRound ? await storage.getGameRound(input.roundId) : null; 
      // wait I don't have getGameRound in IStorage, let's just query db directly here or add it.
      const [dbRound] = await db.select().from(gameRounds).where(eq(gameRounds.id, input.roundId));
      
      if (!dbRound || dbRound.userId !== req.session.userId!) {
        return res.status(404).json({ message: "Round not found" });
      }

      if (dbRound.status === "finished") {
        return res.status(400).json({ message: "Round already finished" });
      }

      const user = await storage.getUser(dbRound.userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      // Calculate payout based on algorithm
      let maxMultiplier = 1;
      if (dbRound.difficulty === "medium") maxMultiplier = 2;
      if (dbRound.difficulty === "high") maxMultiplier = 3;

      let payout = 0;

      if (input.lostToJoker) {
        payout = 0; // Lost everything
      } else if (input.hitJoker) {
        payout = dbRound.betAmount * maxMultiplier; // Max payout
      } else {
        // Small rewards/penalties based on ships hit
        // Each ship might be +- 5 cents, just an approximation based on shipsHit
        // We will simulate the algorithm here:
        // A simple random factor based on ships hit.
        let reward = input.shipsHit * 5; // 5 cents per ship
        payout = Math.min(dbRound.betAmount + reward, dbRound.betAmount * maxMultiplier);
      }

      // If user is influencer, they might get slightly better odds or it's just visual. 
      // Platform takes 40%, 60% pool. We must ensure the pool can afford this payout.
      const stats = await storage.getPlatformStats();
      if (payout > 0 && stats.rewardPool < payout && !user.isInfluencer) {
        // If pool doesn't have enough money and user is not an influencer (influencers can drain infinite fake money if we want, but let's be safe)
        // Just cap the payout to the reward pool
        payout = Math.max(0, stats.rewardPool);
      }

      // Finalize payout
      const updatedRound = await storage.updateGameRound(dbRound.id, payout, "finished");

      if (payout > 0) {
        await storage.updateUser(user.id, user.balance + payout);
        await storage.updatePlatformStats(0, payout);
      }

      res.status(200).json(updatedRound);
    } catch (err) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  // === ADMIN ===
  app.get(api.admin.stats.path, requireAdmin, async (req, res) => {
    const stats = await storage.getPlatformStats();
    res.status(200).json(stats);
  });

  app.get(api.admin.users.path, requireAdmin, async (req, res) => {
    const allUsers = await storage.getAllUsers();
    // exclude passwords
    const safeUsers = allUsers.map(u => ({ ...u, password: "" }));
    res.status(200).json(safeUsers);
  });

  app.put(api.admin.updateUser.path, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const input = api.admin.updateUser.input.parse(req.body);
      const user = await storage.updateUserAdmin(id, input);
      res.status(200).json({ ...user, password: "" });
    } catch (err) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  return httpServer;
}
