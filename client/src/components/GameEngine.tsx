import React, { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { NeonButton } from "./NeonUI";
import { formatMoney } from "@/lib/format";
import { Rocket, Target, Skull } from "lucide-react";

interface GameEngineProps {
  betAmount: number;
  difficulty: "low" | "medium" | "high";
  onGameEnd: (shipsHit: number, hitJoker: boolean, lostToJoker: boolean) => void;
}

interface Entity {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  speedY?: number;
  isJoker?: boolean;
  markedForDeletion?: boolean;
}

export function GameEngine({ betAmount, difficulty, onGameEnd }: GameEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [countdown, setCountdown] = useState(30); // 30 second survival
  const [score, setScore] = useState(0);
  
  // Game State Ref (Mutable for requestAnimationFrame)
  const gameState = useRef({
    isPlaying: false,
    score: 0,
    timeRemaining: 30,
    player: { x: 150, y: 500, width: 30, height: 40, color: "#00FFFF" },
    bullets: [] as Entity[],
    enemies: [] as Entity[],
    particles: [] as any[],
    lastShot: 0,
    lastEnemySpawn: 0,
    hitJoker: false,
    lostToJoker: false,
    gameOver: false,
  });

  const getDifficultyParams = () => {
    switch (difficulty) {
      case "low": return { enemySpeed: 2, spawnRate: 1500, jokerChance: 0.05 };
      case "medium": return { enemySpeed: 3.5, spawnRate: 1000, jokerChance: 0.08 };
      case "high": return { enemySpeed: 5, spawnRate: 600, jokerChance: 0.12 };
      default: return { enemySpeed: 3, spawnRate: 1000, jokerChance: 0.1 };
    }
  };

  const startGame = () => {
    setIsPlaying(true);
    setScore(0);
    setCountdown(30);
    
    gameState.current = {
      isPlaying: true,
      score: 0,
      timeRemaining: 30,
      player: { x: window.innerWidth > 400 ? 180 : window.innerWidth/2 - 15, y: window.innerHeight * 0.7, width: 30, height: 40, color: "#00FFFF" },
      bullets: [],
      enemies: [],
      particles: [],
      lastShot: performance.now(),
      lastEnemySpawn: performance.now(),
      hitJoker: false,
      lostToJoker: false,
      gameOver: false,
    };
    
    requestAnimationFrame(gameLoop);
  };

  const createExplosion = (x: number, y: number, color: string) => {
    for (let i = 0; i < 15; i++) {
      gameState.current.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10,
        life: 1,
        color
      });
    }
  };

  const gameLoop = (timestamp: number) => {
    if (!gameState.current.isPlaying) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return requestAnimationFrame(gameLoop);
    const ctx = canvas.getContext("2d");
    if (!ctx) return requestAnimationFrame(gameLoop);

    const { player, bullets, enemies, particles } = gameState.current;
    const diff = getDifficultyParams();

    // 1. UPDATE STATE
    // Shooting
    if (timestamp - gameState.current.lastShot > 300) {
      bullets.push({
        x: player.x + player.width / 2 - 2,
        y: player.y,
        width: 4,
        height: 15,
        color: "#FF00FF",
        speedY: -10
      });
      gameState.current.lastShot = timestamp;
    }

    // Spawning Enemies
    if (timestamp - gameState.current.lastEnemySpawn > diff.spawnRate) {
      const isJoker = Math.random() < diff.jokerChance;
      enemies.push({
        x: Math.random() * (canvas.width - 40),
        y: -40,
        width: 40,
        height: 40,
        color: isJoker ? "#FFFF00" : "#FF0000",
        speedY: diff.enemySpeed + (Math.random() * 2),
        isJoker
      });
      gameState.current.lastEnemySpawn = timestamp;
    }

    // Move Bullets
    bullets.forEach(b => { b.y += b.speedY!; });
    gameState.current.bullets = bullets.filter(b => b.y > -20 && !b.markedForDeletion);

    // Move Enemies
    enemies.forEach(e => { e.y += e.speedY!; });
    gameState.current.enemies = enemies.filter(e => e.y < canvas.height + 20 && !e.markedForDeletion);

    // Move Particles
    gameState.current.particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.05;
    });
    gameState.current.particles = gameState.current.particles.filter(p => p.life > 0);

    // Collisions (Bullet -> Enemy)
    bullets.forEach(b => {
      enemies.forEach(e => {
        if (!b.markedForDeletion && !e.markedForDeletion &&
            b.x < e.x + e.width && b.x + b.width > e.x &&
            b.y < e.y + e.height && b.y + b.height > e.y) {
          b.markedForDeletion = true;
          e.markedForDeletion = true;
          createExplosion(e.x + e.width/2, e.y + e.height/2, e.color);
          
          if (e.isJoker) {
            gameState.current.hitJoker = true;
            // Determine fate: Win Max or Lose All
            gameState.current.lostToJoker = Math.random() > 0.5;
            endMatch();
          } else {
            gameState.current.score += 1;
            setScore(gameState.current.score);
          }
        }
      });
    });

    // Collision (Enemy -> Player)
    enemies.forEach(e => {
      if (!e.markedForDeletion &&
          player.x < e.x + e.width && player.x + player.width > e.x &&
          player.y < e.y + e.height && player.y + player.height > e.y) {
        createExplosion(player.x + player.width/2, player.y + player.height/2, player.color);
        endMatch(); // Player died
      }
    });

    // 2. DRAW
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid (retro effect)
    ctx.strokeStyle = "rgba(0, 255, 255, 0.1)";
    ctx.lineWidth = 1;
    const offset = (timestamp / 20) % 40;
    for (let i = 0; i < canvas.height; i += 40) {
      ctx.beginPath();
      ctx.moveTo(0, i + offset);
      ctx.lineTo(canvas.width, i + offset);
      ctx.stroke();
    }

    // Draw Player
    ctx.fillStyle = player.color;
    ctx.shadowBlur = 10;
    ctx.shadowColor = player.color;
    ctx.fillRect(player.x, player.y, player.width, player.height);
    ctx.shadowBlur = 0;

    // Draw Bullets
    bullets.forEach(b => {
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, b.width, b.height);
    });

    // Draw Enemies
    enemies.forEach(e => {
      ctx.fillStyle = e.color;
      if (e.isJoker) {
        ctx.shadowBlur = 15;
        ctx.shadowColor = e.color;
      }
      ctx.fillRect(e.x, e.y, e.width, e.height);
      ctx.shadowBlur = 0;
    });

    // Draw Particles
    gameState.current.particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    if (gameState.current.isPlaying) {
      requestAnimationFrame(gameLoop);
    }
  };

  const endMatch = () => {
    gameState.current.isPlaying = false;
    setIsPlaying(false);
    
    if (!gameState.current.lostToJoker) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#FF00FF', '#00FFFF', '#FFFF00']
      });
    }

    onGameEnd(
      gameState.current.score,
      gameState.current.hitJoker,
      gameState.current.lostToJoker
    );
  };

  // Timer interval
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying && countdown > 0) {
      interval = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) {
            endMatch();
            return 0;
          }
          return c - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, countdown]);

  // Handle Input
  useEffect(() => {
    const handleMove = (e: MouseEvent | TouchEvent) => {
      if (!isPlaying || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const clientX = 'touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
      const x = clientX - rect.left;
      
      // Keep player inside canvas
      gameState.current.player.x = Math.max(0, Math.min(x - gameState.current.player.width / 2, canvasRef.current.width - gameState.current.player.width));
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('touchmove', handleMove, { passive: false });

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('touchmove', handleMove);
    };
  }, [isPlaying]);

  // Initialization
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
        gameState.current.player.x = canvas.width / 2 - 15;
        gameState.current.player.y = canvas.height - 80;
      }
    }
  }, []);

  return (
    <div className="relative w-full h-full flex flex-col bg-black overflow-hidden">
      {/* HUD overlay */}
      <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start z-10 pointer-events-none">
        <div className="text-secondary font-display text-shadow-neon-secondary">
          BET: {formatMoney(betAmount)}
          <div className="text-xs text-muted-foreground mt-1">LVL: {difficulty.toUpperCase()}</div>
        </div>
        <div className="text-right">
          <div className="text-primary font-display text-shadow-neon-primary text-xl">
            {countdown}s
          </div>
          <div className="text-white font-sans text-sm mt-1 flex items-center justify-end gap-1">
            <Target className="w-4 h-4 text-destructive" /> {score}
          </div>
        </div>
      </div>

      <canvas 
        ref={canvasRef} 
        className="w-full h-full flex-1 touch-none"
        style={{ cursor: 'crosshair' }}
      />

      {!isPlaying && (
        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20">
          <Rocket className="w-16 h-16 text-primary animate-bounce mb-6 filter drop-shadow-[0_0_15px_rgba(255,0,255,1)]" />
          <h2 className="text-3xl text-white mb-2 text-shadow-neon-primary font-display">SPACE IMPACT</h2>
          <p className="text-muted-foreground mb-8 max-w-[250px] font-sans">
            Survive for 30s. Shoot enemies to increase payout. Hit the Joker for Max Payout... or lose it all!
          </p>
          <NeonButton onClick={startGame} className="w-full max-w-[250px] text-lg py-4">
            INITIATE LAUNCH
          </NeonButton>
        </div>
      )}
    </div>
  );
}
