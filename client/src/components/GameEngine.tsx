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
  rotation?: number;
}

interface Star {
  x: number;
  y: number;
  z: number;
  size: number;
}

interface Trail {
  x: number;
  y: number;
  age: number;
  color: string;
}

export function GameEngine({ betAmount, difficulty, onGameEnd }: GameEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const [score, setScore] = useState(0);
  
  // Game State Ref
  const gameState = useRef({
    isPlaying: false,
    score: 0,
    timeRemaining: 30,
    player: { x: 150, y: 500, width: 40, height: 50, color: "#00FFFF", rotation: 0 },
    bullets: [] as Entity[],
    enemies: [] as Entity[],
    particles: [] as any[],
    trails: [] as Trail[],
    stars: [] as Star[],
    starOffset: 0,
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

  const initStars = (canvas: HTMLCanvasElement) => {
    const stars: Star[] = [];
    for (let i = 0; i < 200; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        z: Math.random() * 100,
        size: Math.random() * 1.5
      });
    }
    gameState.current.stars = stars;
  };

  const createExplosion = (x: number, y: number, color: string, isJoker: boolean = false) => {
    const particleCount = isJoker ? 30 : 15;
    const speed = isJoker ? 15 : 10;
    
    for (let i = 0; i < particleCount; i++) {
      gameState.current.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * speed,
        vy: (Math.random() - 0.5) * speed,
        life: 1,
        color: isJoker ? (Math.random() > 0.5 ? "#FFFF00" : "#FF00FF") : color,
        size: isJoker ? Math.random() * 8 + 4 : Math.random() * 4 + 2
      });
    }
  };

  const drawPlayerShip = (ctx: CanvasRenderingContext2D, x: number, y: number, color: string) => {
    ctx.save();
    ctx.translate(x, y);
    
    // Glow effect
    ctx.shadowBlur = 20;
    ctx.shadowColor = color;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 15;
    ctx.shadowColor = color;
    
    // Main body (triangle pointing up)
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(15, 15);
    ctx.lineTo(0, 5);
    ctx.lineTo(-15, 15);
    ctx.closePath();
    ctx.fill();
    
    // Cockpit
    ctx.fillStyle = "#FFFFFF";
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(0, -5, 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Engines
    ctx.fillStyle = "#FF6600";
    ctx.globalAlpha = 0.6;
    ctx.fillRect(-8, 12, 4, 8);
    ctx.fillRect(4, 12, 4, 8);
    
    ctx.restore();
  };

  const drawEnemy = (ctx: CanvasRenderingContext2D, x: number, y: number, color: string, isJoker: boolean) => {
    ctx.save();
    ctx.translate(x, y);
    
    if (isJoker) {
      // Joker ship - spinning hazard symbol
      ctx.shadowBlur = 25;
      ctx.shadowColor = color;
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.arc(0, 0, 25, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.globalAlpha = 1;
      // Draw star pattern
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const x1 = Math.cos(angle) * 20;
        const y1 = Math.sin(angle) * 20;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x1, y1, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Regular enemy - diamond/arrow shape
      ctx.shadowBlur = 15;
      ctx.shadowColor = color;
      ctx.fillStyle = color;
      
      ctx.beginPath();
      ctx.moveTo(0, 20);     // Bottom point
      ctx.lineTo(15, 0);      // Right
      ctx.lineTo(0, -15);     // Top
      ctx.lineTo(-15, 0);     // Left
      ctx.closePath();
      ctx.fill();
      
      // Inner accent
      ctx.fillStyle = "#FFFFFF";
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, -8);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
    }
    
    ctx.restore();
  };

  const drawBullet = (ctx: CanvasRenderingContext2D, x: number, y: number, color: string) => {
    ctx.save();
    ctx.shadowBlur = 10;
    ctx.shadowColor = color;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Trailing glow
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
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
        x: player.x,
        y: player.y - 20,
        width: 8,
        height: 15,
        color: "#FF00FF",
        speedY: -12
      });
      gameState.current.lastShot = timestamp;
    }

    // Spawning Enemies
    if (timestamp - gameState.current.lastEnemySpawn > diff.spawnRate) {
      const isJoker = Math.random() < diff.jokerChance;
      enemies.push({
        x: Math.random() * (canvas.width - 40) + 20,
        y: -30,
        width: 40,
        height: 40,
        color: isJoker ? "#FFFF00" : (Math.random() > 0.5 ? "#FF3366" : "#FF6600"),
        speedY: diff.enemySpeed + (Math.random() * 2),
        isJoker,
        rotation: 0
      });
      gameState.current.lastEnemySpawn = timestamp;
    }

    // Move Bullets
    bullets.forEach(b => { 
      b.y += b.speedY!;
      gameState.current.trails.push({
        x: b.x,
        y: b.y,
        age: 0,
        color: b.color
      });
    });
    gameState.current.bullets = bullets.filter(b => b.y > -20 && !b.markedForDeletion);

    // Move Enemies
    enemies.forEach(e => { 
      e.y += e.speedY!;
      e.rotation = (e.rotation || 0) + 2;
    });
    gameState.current.enemies = enemies.filter(e => e.y < canvas.height + 20 && !e.markedForDeletion);

    // Move Particles
    gameState.current.particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.2; // Gravity
      p.life -= 0.05;
    });
    gameState.current.particles = gameState.current.particles.filter(p => p.life > 0);

    // Age trails
    gameState.current.trails.forEach(t => t.age += 0.1);
    gameState.current.trails = gameState.current.trails.filter(t => t.age < 1);

    // Star parallax
    gameState.current.starOffset += diff.enemySpeed * 0.3;

    // Collisions (Bullet -> Enemy)
    bullets.forEach(b => {
      enemies.forEach(e => {
        if (!b.markedForDeletion && !e.markedForDeletion &&
            b.x < e.x + e.width && b.x + b.width > e.x &&
            b.y < e.y + e.height && b.y + b.height > e.y) {
          b.markedForDeletion = true;
          e.markedForDeletion = true;
          createExplosion(e.x, e.y, e.color, e.isJoker);
          
          if (e.isJoker) {
            gameState.current.hitJoker = true;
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
      if (!e.markedForDeletion) {
        const dist = Math.hypot(e.x - player.x, e.y - player.y);
        if (dist < 35) {
          createExplosion(player.x, player.y, player.color);
          endMatch();
        }
      }
    });

    // 2. DRAW
    // Background
    ctx.fillStyle = "#0a0e27";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw parallax starfield
    if (gameState.current.stars.length === 0) {
      initStars(canvas);
    }
    
    gameState.current.stars.forEach(star => {
      const x = star.x;
      const y = (star.y + gameState.current.starOffset) % canvas.height;
      const brightness = star.z / 100;
      ctx.fillStyle = `rgba(255, 255, 255, ${brightness * 0.8})`;
      ctx.beginPath();
      ctx.arc(x, y, star.size, 0, Math.PI * 2);
      ctx.fill();
    });
    
    // Draw grid effect (scrolling)
    ctx.strokeStyle = "rgba(0, 255, 255, 0.08)";
    ctx.lineWidth = 1;
    const gridOffset = (gameState.current.starOffset / 2) % 40;
    for (let i = 0; i < canvas.height; i += 40) {
      ctx.beginPath();
      ctx.moveTo(0, i + gridOffset);
      ctx.lineTo(canvas.width, i + gridOffset);
      ctx.stroke();
    }

    // Draw trails
    gameState.current.trails.forEach(t => {
      ctx.fillStyle = t.color;
      ctx.globalAlpha = (1 - t.age) * 0.6;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Draw Bullets
    bullets.forEach(b => {
      drawBullet(ctx, b.x + b.width / 2, b.y, b.color);
    });

    // Draw Enemies
    enemies.forEach(e => {
      drawEnemy(ctx, e.x, e.y, e.color, e.isJoker || false);
    });

    // Draw Player
    drawPlayerShip(ctx, player.x, player.y, player.color);

    // Draw Particles
    gameState.current.particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life;
      ctx.shadowBlur = 8;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size || 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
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
