import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { GameRound } from "@shared/schema";
import { z } from "zod";

type StartGameInput = z.infer<typeof api.game.start.input>;
type EndGameInput = z.infer<typeof api.game.end.input>;

export function useStartGame() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: StartGameInput) => {
      const res = await fetch(api.game.start.path, {
        method: api.game.start.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to start game");
      }
      return res.json() as Promise<GameRound>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.auth.me.path] }); // Deduct bet
    },
  });
}

export function useEndGame() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: EndGameInput) => {
      const res = await fetch(api.game.end.path, {
        method: api.game.end.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to end game");
      }
      return res.json() as Promise<GameRound>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.auth.me.path] }); // Add payout
    },
  });
}
