import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { useEndGame } from "@/hooks/use-game";
import { GameEngine } from "@/components/GameEngine";
import { NeonButton, NeonCard } from "@/components/NeonUI";
import { formatMoney } from "@/lib/format";
import { Loader2, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function GamePage() {
  const { id } = useParams();
  const [location, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const betAmount = parseInt(searchParams.get("bet") || "100", 10);
  const difficulty = (searchParams.get("diff") || "medium") as "low" | "medium" | "high";
  
  const endGame = useEndGame();
  const { toast } = useToast();
  
  const [isFinished, setIsFinished] = useState(false);
  const [result, setResult] = useState<{payout: number, hitJoker: boolean, lostToJoker: boolean} | null>(null);

  const handleGameEnd = (shipsHit: number, hitJoker: boolean, lostToJoker: boolean) => {
    endGame.mutate(
      { roundId: Number(id), shipsHit, hitJoker, lostToJoker },
      {
        onSuccess: (round) => {
          setResult({ payout: round.payout, hitJoker, lostToJoker });
          setIsFinished(true);
        },
        onError: (err) => {
          toast({ title: "Error submitting score", description: err.message, variant: "destructive" });
          setLocation("/");
        }
      }
    );
  };

  if (isFinished && result) {
    const isWin = result.payout > 0;
    
    return (
      <div className="mobile-container flex flex-col items-center justify-center p-6 scanline bg-black">
        <NeonCard variant={isWin ? "secondary" : "destructive"} className="w-full text-center py-10">
          <h2 className="text-4xl font-display mb-2 text-white">
            {isWin ? "MISSION SUCCESS" : "MISSION FAILED"}
          </h2>
          
          {result.hitJoker && (
            <div className="text-accent text-sm uppercase tracking-widest animate-pulse mb-4">
              JOKER ENCOUNTERED
            </div>
          )}

          <div className="my-8">
            <p className="text-muted-foreground text-sm uppercase mb-1">Total Payout</p>
            <div className={`text-5xl font-display ${isWin ? 'text-secondary text-shadow-neon-secondary' : 'text-destructive text-shadow-neon-primary'}`}>
              {formatMoney(result.payout)}
            </div>
          </div>

          <NeonButton onClick={() => setLocation("/")} fullWidth className="mt-8">
            RETURN TO HUB
          </NeonButton>
        </NeonCard>
      </div>
    );
  }

  if (endGame.isPending) {
    return (
      <div className="mobile-container flex items-center justify-center bg-black">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
          <p className="text-primary font-display animate-pulse">TRANSMITTING SECURE DATA...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mobile-container bg-black h-screen overflow-hidden relative">
      <GameEngine 
        betAmount={betAmount} 
        difficulty={difficulty} 
        onGameEnd={handleGameEnd} 
      />
      {/* Abort button visible before playing? No, they paid. So just GameEngine handles UI. */}
    </div>
  );
}
