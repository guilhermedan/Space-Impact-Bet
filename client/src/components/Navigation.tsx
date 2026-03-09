import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { formatMoney } from "@/lib/format";
import { Wallet, LogOut, ShieldAlert, Rocket, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

export function TopNav() {
  const { user, logout } = useAuth();

  if (!user) return null;

  return (
    <div className="sticky top-0 z-50 flex items-center justify-between p-4 bg-background/90 backdrop-blur-md border-b border-primary/30">
      <div className="flex items-center gap-2">
        <Rocket className="w-6 h-6 text-primary animate-pulse" />
        <div>
          <div className="text-xs text-muted-foreground font-sans">{user.username}</div>
          <div className="font-display text-secondary text-shadow-neon-secondary">
            {formatMoney(user.balance)}
          </div>
        </div>
      </div>
      <button
        onClick={() => logout.mutate()}
        className="p-2 text-muted-foreground hover:text-destructive transition-colors"
        title="Logout"
      >
        <LogOut className="w-5 h-5" />
      </button>
    </div>
  );
}

export function BottomNav() {
  const [location] = useLocation();
  const { user } = useAuth();

  if (!user) return null;

  const links = [
    { href: "/", icon: Rocket, label: "Play" },
    { href: "/deposit", icon: Wallet, label: "Deposit" },
  ];

  if (user.isAdmin) {
    links.push({ href: "/admin", icon: Settings, label: "Admin" });
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-t border-primary/30 max-w-md mx-auto">
      <div className="flex justify-around items-center p-2">
        {links.map((link) => {
          const isActive = location === link.href;
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex flex-col items-center p-2 min-w-[80px] transition-all duration-300",
                isActive ? "text-primary text-shadow-neon-primary scale-110" : "text-muted-foreground hover:text-secondary"
              )}
            >
              <Icon className={cn("w-6 h-6 mb-1", isActive && "filter drop-shadow-[0_0_8px_rgba(255,0,255,0.8)]")} />
              <span className="text-[10px] font-display uppercase tracking-wider">{link.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
