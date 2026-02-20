import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, RotateCcw, Trophy } from 'lucide-react';

// --- Game Constants & Types ---
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const PADDLE_WIDTH = 100;
const PADDLE_HEIGHT = 16;
const BALL_RADIUS = 6;
const BRICK_ROW_COUNT = 6;
const BRICK_COL_COUNT = 8;
const BRICK_PADDING = 10;
const BRICK_OFFSET_TOP = 60;
const BRICK_OFFSET_LEFT = 35;
const BRICK_WIDTH = (CANVAS_WIDTH - (BRICK_OFFSET_LEFT * 2) - (BRICK_PADDING * (BRICK_COL_COUNT - 1))) / BRICK_COL_COUNT;
const BRICK_HEIGHT = 24;

interface Ball {
  x: number;
  y: number;
  dx: number;
  dy: number;
  speed: number;
}

interface Particle {
  x: number;
  y: number;
  dx: number;
  dy: number;
  life: number;
  color: string;
  size: number;
}

interface Brick {
  x: number;
  y: number;
  status: number; // 1 = active, 0 = destroyed
  color: string;
}

// --- Helper Functions ---
const randomColor = () => {
  const colors = ['#f472b6', '#a78bfa', '#34d399', '#60a5fa', '#fbbf24'];
  return colors[Math.floor(Math.random() * colors.length)];
};

export default function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'GAME_OVER' | 'VICTORY'>('MENU');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  // Game State Refs (Mutable for performance in game loop)
  const paddleX = useRef(CANVAS_WIDTH / 2 - PADDLE_WIDTH / 2);
  const ball = useRef<Ball>({ x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT - 30, dx: 4, dy: -4, speed: 6 });
  const bricks = useRef<Brick[]>([]);
  const particles = useRef<Particle[]>([]);
  const shake = useRef(0);

  // Initialize Bricks
  const initBricks = () => {
    const newBricks: Brick[] = [];
    for (let c = 0; c < BRICK_COL_COUNT; c++) {
      for (let r = 0; r < BRICK_ROW_COUNT; r++) {
        const brickX = (c * (BRICK_WIDTH + BRICK_PADDING)) + BRICK_OFFSET_LEFT;
        const brickY = (r * (BRICK_HEIGHT + BRICK_PADDING)) + BRICK_OFFSET_TOP;
        newBricks.push({ x: brickX, y: brickY, status: 1, color: randomColor() });
      }
    }
    bricks.current = newBricks;
  };

  // Create Explosion
  const createExplosion = (x: number, y: number, color: string) => {
    for (let i = 0; i < 15; i++) {
      particles.current.push({
        x,
        y,
        dx: (Math.random() - 0.5) * 8,
        dy: (Math.random() - 0.5) * 8,
        life: 1.0,
        color,
        size: Math.random() * 4 + 2
      });
    }
  };

  // Reset Game
  const resetGame = () => {
    paddleX.current = CANVAS_WIDTH / 2 - PADDLE_WIDTH / 2;
    ball.current = { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT - 30, dx: 4 * (Math.random() > 0.5 ? 1 : -1), dy: -4, speed: 6 };
    initBricks();
    particles.current = [];
    setScore(0);
    shake.current = 0;
    setGameState('PLAYING');
  };

  // Game Loop
  const update = () => {
    if (gameState !== 'PLAYING') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear Canvas
    ctx.fillStyle = '#09090b'; // Zinc-950
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Apply Screen Shake
    let shakeX = 0;
    let shakeY = 0;
    if (shake.current > 0) {
      shakeX = (Math.random() - 0.5) * shake.current;
      shakeY = (Math.random() - 0.5) * shake.current;
      shake.current *= 0.9;
      if (shake.current < 0.5) shake.current = 0;
    }
    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Draw Bricks
    let activeBricks = 0;
    bricks.current.forEach(brick => {
      if (brick.status === 1) {
        activeBricks++;
        ctx.beginPath();
        ctx.roundRect(brick.x, brick.y, BRICK_WIDTH, BRICK_HEIGHT, 4);
        ctx.fillStyle = brick.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = brick.color;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.closePath();

        // Collision Detection
        if (
          ball.current.x > brick.x &&
          ball.current.x < brick.x + BRICK_WIDTH &&
          ball.current.y > brick.y &&
          ball.current.y < brick.y + BRICK_HEIGHT
        ) {
          ball.current.dy = -ball.current.dy;
          brick.status = 0;
          setScore(prev => prev + 100);
          createExplosion(brick.x + BRICK_WIDTH / 2, brick.y + BRICK_HEIGHT / 2, brick.color);
          shake.current = 10;
        }
      }
    });

    if (activeBricks === 0) {
      setGameState('VICTORY');
    }

    // Draw Paddle
    ctx.beginPath();
    ctx.roundRect(paddleX.current, CANVAS_HEIGHT - PADDLE_HEIGHT - 10, PADDLE_WIDTH, PADDLE_HEIGHT, 8);
    ctx.fillStyle = '#38bdf8'; // Sky-400
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#0ea5e9';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.closePath();

    // Draw Ball
    ctx.beginPath();
    ctx.arc(ball.current.x, ball.current.y, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ffffff';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.closePath();

    // Draw Particles
    particles.current.forEach((p, index) => {
      p.x += p.dx;
      p.y += p.dy;
      p.life -= 0.02;
      if (p.life <= 0) {
        particles.current.splice(index, 1);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life;
        ctx.fill();
        ctx.globalAlpha = 1.0;
        ctx.closePath();
      }
    });

    // Move Ball
    ball.current.x += ball.current.dx;
    ball.current.y += ball.current.dy;

    // Wall Collision
    if (ball.current.x + ball.current.dx > CANVAS_WIDTH - BALL_RADIUS || ball.current.x + ball.current.dx < BALL_RADIUS) {
      ball.current.dx = -ball.current.dx;
    }
    if (ball.current.y + ball.current.dy < BALL_RADIUS) {
      ball.current.dy = -ball.current.dy;
    } else if (ball.current.y + ball.current.dy > CANVAS_HEIGHT - BALL_RADIUS) {
      // Ball lost
      if (score > highScore) setHighScore(score);
      setGameState('GAME_OVER');
    }

    // Paddle Collision
    if (
      ball.current.y + BALL_RADIUS >= CANVAS_HEIGHT - PADDLE_HEIGHT - 10 &&
      ball.current.x >= paddleX.current &&
      ball.current.x <= paddleX.current + PADDLE_WIDTH
    ) {
      // Calculate angle based on where it hit the paddle
      let collidePoint = ball.current.x - (paddleX.current + PADDLE_WIDTH / 2);
      collidePoint = collidePoint / (PADDLE_WIDTH / 2);
      
      let angle = collidePoint * (Math.PI / 3); // Max 60 degrees
      ball.current.dx = ball.current.speed * Math.sin(angle);
      ball.current.dy = -ball.current.speed * Math.cos(angle);
      
      // Speed up slightly
      ball.current.speed = Math.min(ball.current.speed + 0.2, 12);
      
      // Juice
      createExplosion(ball.current.x, CANVAS_HEIGHT - PADDLE_HEIGHT - 10, '#38bdf8');
    }

    ctx.restore();
    requestRef.current = requestAnimationFrame(update);
  };

  // Input Handling
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (gameState !== 'PLAYING') return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      const relativeX = e.clientX - rect.left;
      // Scale for canvas resolution vs display size
      const scaleX = CANVAS_WIDTH / rect.width;
      const canvasX = relativeX * scaleX;
      
      paddleX.current = Math.max(0, Math.min(CANVAS_WIDTH - PADDLE_WIDTH, canvasX - PADDLE_WIDTH / 2));
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (gameState !== 'PLAYING') return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      const relativeX = e.touches[0].clientX - rect.left;
      const scaleX = CANVAS_WIDTH / rect.width;
      const canvasX = relativeX * scaleX;
      paddleX.current = Math.max(0, Math.min(CANVAS_WIDTH - PADDLE_WIDTH, canvasX - PADDLE_WIDTH / 2));
    }
  };

  useEffect(() => {
    if (gameState === 'PLAYING') {
      requestRef.current = requestAnimationFrame(update);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState]);

  // Initial draw for menu background
  useEffect(() => {
    if (gameState === 'MENU' && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        initBricks(); // Show bricks in background
        bricks.current.forEach(brick => {
           ctx.beginPath();
           ctx.roundRect(brick.x, brick.y, BRICK_WIDTH, BRICK_HEIGHT, 4);
           ctx.fillStyle = brick.color;
           ctx.globalAlpha = 0.3;
           ctx.fill();
           ctx.globalAlpha = 1.0;
           ctx.closePath();
        });
      }
    }
  }, [gameState]);

  return (
    <div className="relative w-full max-w-4xl mx-auto aspect-[4/3] bg-zinc-900 rounded-2xl overflow-hidden shadow-2xl border border-zinc-800">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="w-full h-full touch-none cursor-none"
        onMouseMove={handleMouseMove}
        onTouchMove={handleTouchMove}
      />

      {/* UI Overlay */}
      <div className="absolute top-4 left-6 text-white font-mono text-xl font-bold tracking-wider pointer-events-none select-none drop-shadow-md">
        SCORE: {score.toString().padStart(6, '0')}
      </div>
      <div className="absolute top-4 right-6 text-yellow-400 font-mono text-xl font-bold tracking-wider pointer-events-none select-none drop-shadow-md flex items-center gap-2">
        <Trophy size={20} />
        HI: {highScore.toString().padStart(6, '0')}
      </div>

      <AnimatePresence>
        {gameState !== 'PLAYING' && (
          <motion.div
            initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
            animate={{ opacity: 1, backdropFilter: 'blur(8px)' }}
            exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-10"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="text-center"
            >
              <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 mb-2 tracking-tighter italic" style={{ fontFamily: '"Arial Black", sans-serif' }}>
                NEON BREAKER
              </h1>
              <p className="text-zinc-400 mb-8 font-mono tracking-widest text-sm">SYSTEM READY // WAITING FOR INPUT</p>

              {gameState === 'GAME_OVER' && (
                <div className="mb-8 text-rose-500 font-bold text-2xl animate-pulse">GAME OVER</div>
              )}
              
              {gameState === 'VICTORY' && (
                <div className="mb-8 text-green-400 font-bold text-2xl animate-bounce">MISSION COMPLETE</div>
              )}

              <button
                onClick={resetGame}
                className="group relative px-8 py-4 bg-white text-black font-bold text-lg tracking-wider hover:bg-cyan-400 transition-colors duration-200 clip-path-slant"
                style={{ clipPath: 'polygon(10% 0, 100% 0, 100% 70%, 90% 100%, 0 100%, 0 30%)' }}
              >
                <span className="flex items-center gap-2">
                  {gameState === 'MENU' ? <Play size={20} /> : <RotateCcw size={20} />}
                  {gameState === 'MENU' ? 'START MISSION' : 'RETRY'}
                </span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
