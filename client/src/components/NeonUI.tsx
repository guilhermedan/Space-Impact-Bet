import React from "react";
import { cn } from "@/lib/utils";

interface NeonButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "accent" | "destructive" | "ghost";
  fullWidth?: boolean;
}

export const NeonButton = React.forwardRef<HTMLButtonElement, NeonButtonProps>(
  ({ className, variant = "primary", fullWidth, children, ...props }, ref) => {
    const variants = {
      primary: "border-primary text-primary hover:bg-primary hover:text-primary-foreground box-shadow-neon-primary",
      secondary: "border-secondary text-secondary hover:bg-secondary hover:text-secondary-foreground box-shadow-neon-secondary",
      accent: "border-accent text-accent hover:bg-accent hover:text-accent-foreground shadow-[0_0_10px_rgba(255,255,0,0.5)] inset-[0_0_10px_rgba(255,255,0,0.2)]",
      destructive: "border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground shadow-[0_0_10px_rgba(255,0,0,0.5)] inset-[0_0_10px_rgba(255,0,0,0.2)]",
      ghost: "border-transparent text-muted-foreground hover:text-primary hover:border-primary/50",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "relative px-6 py-3 border-2 font-display uppercase tracking-widest text-sm transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed",
          variants[variant],
          fullWidth && "w-full",
          className
        )}
        {...props}
      >
        <div className="absolute inset-0 bg-white/5 opacity-0 hover:opacity-100 transition-opacity" />
        {children}
      </button>
    );
  }
);
NeonButton.displayName = "NeonButton";

interface NeonCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "primary" | "secondary" | "muted";
}

export const NeonCard = React.forwardRef<HTMLDivElement, NeonCardProps>(
  ({ className, variant = "muted", children, ...props }, ref) => {
    const variants = {
      primary: "border-primary box-shadow-neon-primary bg-background/80 backdrop-blur",
      secondary: "border-secondary box-shadow-neon-secondary bg-background/80 backdrop-blur",
      muted: "border-muted bg-card/80 backdrop-blur shadow-lg",
    };

    return (
      <div
        ref={ref}
        className={cn(
          "rounded-md border p-6",
          variants[variant],
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);
NeonCard.displayName = "NeonCard";

export const NeonInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "w-full px-4 py-3 bg-input border-2 border-muted text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:box-shadow-neon-primary transition-all font-sans",
          className
        )}
        {...props}
      />
    );
  }
);
NeonInput.displayName = "NeonInput";
