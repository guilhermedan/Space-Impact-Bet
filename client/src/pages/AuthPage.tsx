import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { NeonButton, NeonCard, NeonInput } from "@/components/NeonUI";
import { Rocket, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { login, register } = useAuth();
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;

    const action = isLogin ? login : register;
    action.mutate(
      { username, password },
      {
        onError: (err) => {
          toast({
            title: "Access Denied",
            description: err.message,
            variant: "destructive",
          });
        },
      }
    );
  };

  const isPending = login.isPending || register.isPending;

  return (
    <div className="mobile-container flex flex-col justify-center p-6 scanline">
      <div className="text-center mb-10">
        <Rocket className="w-20 h-20 mx-auto text-primary filter drop-shadow-[0_0_20px_rgba(255,0,255,0.8)] mb-4 animate-pulse" />
        <h1 className="text-4xl text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary text-shadow-neon-primary font-display mb-2">
          SPACE IMPACT
        </h1>
        <p className="text-secondary tracking-widest text-sm uppercase">Casino Edition</p>
      </div>

      <NeonCard variant="primary" className="p-8">
        <h2 className="text-2xl mb-6 text-center font-display text-white">
          {isLogin ? "SYSTEM LOGIN" : "NEW REGISTRATION"}
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Username</label>
            <NeonInput 
              value={username} 
              onChange={(e) => setUsername(e.target.value)} 
              placeholder="PLAYER_1"
              required
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Password</label>
            <NeonInput 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              placeholder="••••••••"
              required
            />
          </div>
          
          <NeonButton 
            type="submit" 
            fullWidth 
            className="mt-6"
            disabled={isPending}
          >
            {isPending ? <Loader2 className="animate-spin mx-auto w-5 h-5" /> : (isLogin ? "ENTER HUB" : "CREATE ACCOUNT")}
          </NeonButton>
        </form>

        <div className="mt-6 text-center">
          <button 
            type="button"
            onClick={() => setIsLogin(!isLogin)}
            className="text-sm text-muted-foreground hover:text-primary transition-colors font-sans"
          >
            {isLogin ? "No account? Initialize sequence." : "Have access code? Login."}
          </button>
        </div>
      </NeonCard>
    </div>
  );
}
