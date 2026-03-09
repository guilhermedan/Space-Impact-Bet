import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useAdminStats, useAdminUsers, useUpdateUser } from "@/hooks/use-admin";
import { TopNav, BottomNav } from "@/components/Navigation";
import { NeonCard, NeonButton, NeonInput } from "@/components/NeonUI";
import { formatMoney } from "@/lib/format";
import { useLocation } from "wouter";
import { Loader2, ShieldAlert, Edit2, CheckCircle2 } from "lucide-react";
import { User } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

function UserEditModal({ user, onClose }: { user: User, onClose: () => void }) {
  const [balance, setBalance] = useState((user.balance / 100).toString());
  const [isInfluencer, setIsInfluencer] = useState(user.isInfluencer);
  const updateUser = useUpdateUser();
  const { toast } = useToast();

  const handleSave = () => {
    updateUser.mutate({
      id: user.id,
      balance: Math.floor(parseFloat(balance) * 100),
      isInfluencer
    }, {
      onSuccess: () => {
        toast({ title: "User updated" });
        onClose();
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <NeonCard className="w-full max-w-sm">
        <h3 className="text-xl text-white font-display mb-4">EDIT: {user.username}</h3>
        
        <div className="space-y-4">
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Set Balance (BRL)</label>
            <NeonInput 
              type="number" 
              value={balance} 
              onChange={e => setBalance(e.target.value)} 
            />
          </div>
          
          <div className="flex items-center gap-3 bg-input p-3 rounded border border-muted">
            <input 
              type="checkbox" 
              id="influencer" 
              checked={isInfluencer} 
              onChange={e => setIsInfluencer(e.target.checked)}
              className="w-5 h-5 accent-primary"
            />
            <label htmlFor="influencer" className="text-white text-sm font-sans cursor-pointer">
              Influencer Account (Better RNG)
            </label>
          </div>

          <div className="flex gap-3 mt-6">
            <NeonButton variant="ghost" fullWidth onClick={onClose}>Cancel</NeonButton>
            <NeonButton fullWidth onClick={handleSave} disabled={updateUser.isPending}>
              {updateUser.isPending ? "SAVING..." : "SAVE"}
            </NeonButton>
          </div>
        </div>
      </NeonCard>
    </div>
  );
}

export default function AdminPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { data: stats, isLoading: statsLoading } = useAdminStats();
  const { data: users, isLoading: usersLoading } = useAdminUsers();
  
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // Security redirect
  if (user && !user.isAdmin) {
    setLocation("/");
    return null;
  }

  return (
    <div className="mobile-container flex flex-col pb-20 scanline">
      <TopNav />
      
      <div className="p-4 flex-1 overflow-y-auto">
        <div className="flex items-center gap-2 mb-6 text-destructive font-display">
          <ShieldAlert className="w-6 h-6" />
          <h2 className="text-xl text-shadow-neon-primary">SYSTEM ADMIN</h2>
        </div>

        {statsLoading ? (
          <Loader2 className="animate-spin text-primary mx-auto my-10" />
        ) : stats ? (
          <div className="grid grid-cols-2 gap-3 mb-8">
            <NeonCard variant="muted" className="p-4 text-center">
              <div className="text-xs text-muted-foreground mb-1">TOTAL DEPOSITS</div>
              <div className="text-secondary font-display text-lg">{formatMoney(stats.totalDeposits)}</div>
            </NeonCard>
            <NeonCard variant="muted" className="p-4 text-center">
              <div className="text-xs text-muted-foreground mb-1">TOTAL PAYOUTS</div>
              <div className="text-destructive font-display text-lg">{formatMoney(stats.totalPayouts)}</div>
            </NeonCard>
            <NeonCard variant="primary" className="p-4 text-center col-span-2">
              <div className="text-xs text-primary-foreground/70 mb-1">REWARD POOL (60%)</div>
              <div className="text-white font-display text-2xl text-shadow-neon-primary">
                {formatMoney(stats.rewardPool)}
              </div>
            </NeonCard>
          </div>
        ) : null}

        <h3 className="font-display text-sm text-white mb-4">USER DATABASE</h3>
        
        {usersLoading ? (
          <Loader2 className="animate-spin text-primary mx-auto" />
        ) : (
          <div className="space-y-3">
            {users?.map(u => (
              <div key={u.id} className="bg-card border border-muted p-4 rounded flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-white font-sans font-medium">{u.username}</span>
                    {u.isInfluencer && <span className="bg-accent/20 text-accent text-[10px] px-2 py-0.5 rounded border border-accent/50 font-display">VIP</span>}
                    {u.isAdmin && <span className="bg-destructive/20 text-destructive text-[10px] px-2 py-0.5 rounded border border-destructive/50 font-display">ADM</span>}
                  </div>
                  <div className="text-secondary font-display text-sm mt-1">{formatMoney(u.balance)}</div>
                </div>
                <button 
                  onClick={() => setEditingUser(u)}
                  className="p-2 bg-input rounded hover:bg-primary/20 text-muted-foreground hover:text-primary transition-colors border border-transparent hover:border-primary/50"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {editingUser && (
        <UserEditModal user={editingUser} onClose={() => setEditingUser(null)} />
      )}

      <BottomNav />
    </div>
  );
}
