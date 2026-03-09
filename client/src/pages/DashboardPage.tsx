import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useStartGame } from "@/hooks/use-game";
import { useLocation } from "wouter";
import { TopNav, BottomNav } from "@/components/Navigation";
import { NeonButton, NeonCard } from "@/components/NeonUI";
import { formatMoney } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { Crosshair, Trophy, Skull } from "lucide-react";

export default function DashboardPage() {
  const { user } = useAuth();
  const startGame = useStartGame();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [betAmount, setBetAmount] = useState<number>(500); // R$5.00
  const [difficulty, setDifficulty] = useState<"low" | "medium" | "high">("medium");

  if (!user) return null;

  const handleStart = () => {
    if (user.balance < betAmount) {
      toast({
        title: "Insufficient Funds",
        description: "Please deposit more credits to play.",
        variant: "destructive"
      });
      return;
    }

    startGame.mutate(
      { betAmount, difficulty },
      {
        onSuccess: (round) => {
          // Navigate to game view with round info
          setLocation(`/game/${round.id}?bet=${betAmount}&diff=${difficulty}`);
        },
        onError: (err) => {
          toast({ title: "Error starting game", description: err.message, variant: "destructive" });
        }
      }
    );
  };

  const getMultiplier = () => {
    if (difficulty === "low") return "1x";
    if (difficulty === "medium") return "2x";
    return "3x";
  };

  return (
    <div className="mobile-container flex flex-col pb-20 scanline">
      <TopNav />
      
      <div className="p-4 flex-1 overflow-y-auto">
        <NeonCard variant="primary" className="mb-6 text-center">
          <h2 className="text-sm text-muted-foreground uppercase tracking-wider mb-1 font-display">Available Balance</h2>
          <div className="text-4xl text-primary font-display text-shadow-neon-primary mb-2">
            {formatMoney(user.balance)}
          </div>
          <div className="flex justify-center gap-4 mt-4 text-xs font-sans">
            <div className="bg-background/50 px-3 py-1 rounded border border-secondary/30 text-secondary">
              Status: <span className={user.isInfluencer ? "text-accent" : "text-white"}>{user.isInfluencer ? "VIP" : "Standard"}</span>
            </div>
          </div>
        </NeonCard>

        <h3 className="font-display text-white mb-4 flex items-center gap-2">
          <Crosshair className="text-secondary" /> MISSION SETUP
        </h3>

        <NeonCard className="space-y-6">
          <div>
            <label className="text-sm text-muted-foreground uppercase mb-2 block font-display">Bet Amount</label>
            <div className="grid grid-cols-3 gap-2 mb-2">
              {[100, 500, 1000].map(amt => (
                <button
                  key={amt}
                  onClick={() => setBetAmount(amt)}
                  className={`py-2 rounded font-sans transition-all border ${betAmount === amt ? 'bg-primary/20 border-primary text-white box-shadow-neon-primary' : 'border-muted text-muted-foreground hover:border-primary/50'}`}
                >
                  {formatMoney(amt)}
                </button>
              ))}
            </div>
            <div className="flex gap-2 items-center">
              <span className="text-muted-foreground">R$</span>
              <input 
                type="number" 
                min="1"
                step="1"
                value={betAmount / 100}
                onChange={(e) => setBetAmount(Math.max(100, Math.floor(parseFloat(e.target.value) * 100)))}
                className="flex-1 bg-input border-2 border-muted rounded px-3 py-2 text-white focus:outline-none focus:border-secondary transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="text-sm text-muted-foreground uppercase mb-2 block font-display">Difficulty</label>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as const).map(diff => (
                <button
                  key={diff}
                  onClick={() => setDifficulty(diff)}
                  className={`py-2 rounded font-display text-xs uppercase transition-all border ${difficulty === diff ? 'bg-secondary/20 border-secondary text-white box-shadow-neon-secondary' : 'border-muted text-muted-foreground hover:border-secondary/50'}`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-background p-4 rounded border border-muted/50">
            <div className="flex justify-between items-center text-sm font-sans mb-1">
              <span className="text-muted-foreground">Max Potential Win:</span>
              <span className="text-accent font-bold">{getMultiplier()} Bet</span>
            </div>
            <div className="text-xs text-muted-foreground mt-2 border-t border-muted/30 pt-2 flex items-start gap-2">
              <Trophy className="w-4 h-4 text-primary shrink-0" />
              Survive to claim base payout. Shoot enemies to increase it. Hit the Joker to win the MAX or lose it all!
            </div>
          </div>

          <NeonButton 
            fullWidth 
            onClick={handleStart} 
            disabled={startGame.isPending}
            className="h-16 text-xl"
          >
            {startGame.isPending ? "INITIALIZING..." : "LAUNCH MISSION"}
          </NeonButton>
        </NeonCard>
      </div>

      <BottomNav />
    </div>
  );
}
