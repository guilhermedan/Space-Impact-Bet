import { z } from 'zod';
import { insertUserSchema, insertDepositSchema, startGameSchema, endGameSchema, users, deposits, gameRounds, platformStats } from './schema';

export const errorSchemas = {
  validation: z.object({ message: z.string(), field: z.string().optional() }),
  notFound: z.object({ message: z.string() }),
  unauthorized: z.object({ message: z.string() }),
  internal: z.object({ message: z.string() }),
};

export const api = {
  auth: {
    register: {
      method: 'POST' as const,
      path: '/api/register' as const,
      input: insertUserSchema,
      responses: { 201: z.custom<typeof users.$inferSelect>(), 400: errorSchemas.validation }
    },
    login: {
      method: 'POST' as const,
      path: '/api/login' as const,
      input: insertUserSchema,
      responses: { 200: z.custom<typeof users.$inferSelect>(), 401: errorSchemas.unauthorized }
    },
    logout: {
      method: 'POST' as const,
      path: '/api/logout' as const,
      responses: { 200: z.object({ message: z.string() }) }
    },
    me: {
      method: 'GET' as const,
      path: '/api/user' as const,
      responses: { 200: z.custom<typeof users.$inferSelect>(), 401: errorSchemas.unauthorized }
    }
  },
  deposits: {
    create: {
      method: 'POST' as const,
      path: '/api/deposits' as const,
      input: insertDepositSchema,
      responses: { 201: z.custom<typeof deposits.$inferSelect>(), 401: errorSchemas.unauthorized }
    },
    list: {
      method: 'GET' as const,
      path: '/api/deposits' as const,
      responses: { 200: z.array(z.custom<typeof deposits.$inferSelect>()), 401: errorSchemas.unauthorized }
    },
    simulatePayment: {
      method: 'POST' as const,
      path: '/api/deposits/:id/simulate' as const,
      responses: { 200: z.custom<typeof deposits.$inferSelect>(), 404: errorSchemas.notFound }
    }
  },
  game: {
    start: {
      method: 'POST' as const,
      path: '/api/game/start' as const,
      input: startGameSchema,
      responses: { 200: z.custom<typeof gameRounds.$inferSelect>(), 400: errorSchemas.validation, 401: errorSchemas.unauthorized }
    },
    end: {
      method: 'POST' as const,
      path: '/api/game/end' as const,
      input: endGameSchema,
      responses: { 200: z.custom<typeof gameRounds.$inferSelect>(), 400: errorSchemas.validation, 401: errorSchemas.unauthorized, 404: errorSchemas.notFound }
    }
  },
  admin: {
    stats: {
      method: 'GET' as const,
      path: '/api/admin/stats' as const,
      responses: { 200: z.custom<typeof platformStats.$inferSelect>(), 401: errorSchemas.unauthorized }
    },
    users: {
      method: 'GET' as const,
      path: '/api/admin/users' as const,
      responses: { 200: z.array(z.custom<typeof users.$inferSelect>()), 401: errorSchemas.unauthorized }
    },
    updateUser: {
      method: 'PUT' as const,
      path: '/api/admin/users/:id' as const,
      input: z.object({ balance: z.number().optional(), isInfluencer: z.boolean().optional(), isAdmin: z.boolean().optional() }),
      responses: { 200: z.custom<typeof users.$inferSelect>(), 401: errorSchemas.unauthorized, 404: errorSchemas.notFound }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
