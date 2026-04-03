import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useIntensity } from '../hooks/useIntensity';

const WIDTH = 420;
const HEIGHT = 520;
const PLAYER_W = 36;
const PLAYER_H = 28;
const BLOCK_H = 28;
const COLS = 14; // number of block columns
const BLOCK_W = WIDTH / COLS;
const GAP_COLS = 3; // gap is 3 columns wide
const PLAYER_Y = HEIGHT - PLAYER_H - 24;
const PLAYER_SPEED = 5; // px per frame for keyboard control

interface Block {
  id: number;
  col: number;   // column index (0..COLS-1)
  y: number;
  isGap: boolean;
}

interface GameState {
  playerX: number;
  blocks: Block[];
  score: number;
  gameOver: boolean;
  speed: number;
  gapCol: number;  // leftmost column of gap
  lastRowY: number;
  keys: { left: boolean; right: boolean };
  lastId: number;
  rowSpacing: number; // vertical space between rows
  particles: Particle[];
}

interface Particle {
  x: number; y: number; vx: number; vy: number; life: number; color: string;
}

const Dodger: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<GameState>({
    playerX: WIDTH / 2 - PLAYER_W / 2,
    blocks: [],
    score: 0,
    gameOver: false,
    speed: 1.5,
    gapCol: Math.floor(COLS / 2) - 1,
    lastRowY: -200,
    keys: { left: false, right: false },
    lastId: 0,
    rowSpacing: 180,
    particles: [],
  });
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const { calculateIntensity } = useIntensity();
  const calcRef = useRef(calculateIntensity);
  useEffect(() => { calcRef.current = calculateIntensity; }, [calculateIntensity]);

  const [displayScore, setDisplayScore] = useState(0);
  const [displaySpeed, setDisplaySpeed] = useState('1.5');
  const [gameOver, setGameOver] = useState(false);

  // Spawn a new row at the top
  const spawnRow = (gs: GameState) => {
    // Smoothly wander gap
    const wander = Math.floor(Math.random() * 3) - 1;
    gs.gapCol = Math.max(0, Math.min(COLS - GAP_COLS - 1, gs.gapCol + wander));

    for (let col = 0; col < COLS; col++) {
      const isGap = col >= gs.gapCol && col < gs.gapCol + GAP_COLS;
      gs.blocks.push({
        id: ++gs.lastId,
        col,
        y: -BLOCK_H,
        isGap,
      });
    }
    gs.lastRowY = -BLOCK_H;
  };

  // Draw glowing ship (triangle)
  const drawShip = (ctx: CanvasRenderingContext2D, x: number, y: number, danger: number) => {
    const cx = x + PLAYER_W / 2;

    // Glow
    ctx.shadowColor = danger > 60 ? '#f97316' : danger > 30 ? '#facc15' : '#60a5fa';
    ctx.shadowBlur = 18 + danger * 0.2;

    ctx.beginPath();
    ctx.moveTo(cx, y);                          // nose
    ctx.lineTo(x, y + PLAYER_H);               // bottom-left
    ctx.lineTo(x + PLAYER_W * 0.35, y + PLAYER_H * 0.72); // inner-left
    ctx.lineTo(cx, y + PLAYER_H * 0.85);       // center notch
    ctx.lineTo(x + PLAYER_W * 0.65, y + PLAYER_H * 0.72); // inner-right
    ctx.lineTo(x + PLAYER_W, y + PLAYER_H);    // bottom-right
    ctx.closePath();

    const grad = ctx.createLinearGradient(x, y, x, y + PLAYER_H);
    if (danger > 60) {
      grad.addColorStop(0, '#fff');
      grad.addColorStop(0.4, '#f97316');
      grad.addColorStop(1, '#9a3412');
    } else if (danger > 30) {
      grad.addColorStop(0, '#fff');
      grad.addColorStop(0.4, '#facc15');
      grad.addColorStop(1, '#713f12');
    } else {
      grad.addColorStop(0, '#fff');
      grad.addColorStop(0.4, '#60a5fa');
      grad.addColorStop(1, '#1e3a5f');
    }
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.shadowBlur = 0;
  };

  // Main game loop
  const tick = useCallback((time: number) => {
    const gs = stateRef.current;
    if (gs.gameOver) return;

    const dt = Math.min(time - (lastTimeRef.current || time), 50); // cap delta to 50ms
    lastTimeRef.current = time;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // ---- UPDATE ----

    // Keyboard movement
    const moveSpeed = PLAYER_SPEED * (dt / 16);
    if (gs.keys.left) gs.playerX = Math.max(0, gs.playerX - moveSpeed);
    if (gs.keys.right) gs.playerX = Math.min(WIDTH - PLAYER_W, gs.playerX + moveSpeed);

    // Speed ramp: gentle start, gradual increase
    gs.speed = 1.5 + gs.score * 0.012;
    gs.rowSpacing = Math.max(120, 180 - gs.score * 0.8);

    // Move blocks
    const moveAmt = gs.speed * (dt / 16);
    gs.blocks = gs.blocks.map(b => ({ ...b, y: b.y + moveAmt }));
    gs.lastRowY += moveAmt;

    // Remove off-screen blocks, score per row cleared
    const before = gs.blocks.length;
    gs.blocks = gs.blocks.filter(b => b.y < HEIGHT + BLOCK_H);
    const removed = before - gs.blocks.length;
    if (removed > 0) gs.score += 1;

    // Spawn new row
    if (gs.lastRowY > gs.rowSpacing) {
      spawnRow(gs);
    }

    // Particle update
    gs.particles = gs.particles
      .map(p => ({ ...p, x: p.x + p.vx, y: p.y + p.vy, vy: p.vy + 0.1, life: p.life - 1 }))
      .filter(p => p.life > 0);

    // Collision detection (only with non-gap blocks)
    const pLeft = gs.playerX;
    const pRight = gs.playerX + PLAYER_W;
    const pTop = PLAYER_Y + 4; // slight grace at top
    const pBottom = PLAYER_Y + PLAYER_H - 2;

    for (const b of gs.blocks) {
      if (!b.isGap) {
        const bLeft = b.col * BLOCK_W;
        const bRight = bLeft + BLOCK_W;
        const bTop = b.y;
        const bBottom = b.y + BLOCK_H;

        if (pRight > bLeft + 2 && pLeft < bRight - 2 && pBottom > bTop && pTop < bBottom) {
          // Spawn explosion particles
          for (let i = 0; i < 20; i++) {
            gs.particles.push({
              x: gs.playerX + PLAYER_W / 2, y: PLAYER_Y + PLAYER_H / 2,
              vx: (Math.random() - 0.5) * 6,
              vy: (Math.random() - 0.5) * 6 - 2,
              life: 40 + Math.random() * 20,
              color: ['#f97316', '#facc15', '#fff', '#60a5fa'][Math.floor(Math.random() * 4)],
            });
          }
          gs.gameOver = true;
          setGameOver(true);
          break;
        }
      }
    }

    // Intensity calculation
    const closestDist = gs.blocks
      .filter(b => !b.isGap && b.y < PLAYER_Y && b.y > PLAYER_Y - 200)
      .reduce((min, b) => Math.min(min, PLAYER_Y - b.y - BLOCK_H), 200);
    const danger = Math.max(0, Math.min(100, 100 - (closestDist / 180) * 100));
    const speedInt = Math.min(100, (gs.speed - 1.5) * 12);
    calcRef.current(danger, speedInt, 0);

    // ---- RENDER ----
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    bg.addColorStop(0, '#050510');
    bg.addColorStop(1, '#0a0a1e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Draw subtle grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let col = 0; col <= COLS; col++) {
      ctx.beginPath(); ctx.moveTo(col * BLOCK_W, 0); ctx.lineTo(col * BLOCK_W, HEIGHT); ctx.stroke();
    }

    // Draw blocks
    gs.blocks.forEach(b => {
      const bx = b.col * BLOCK_W;
      if (b.isGap) {
        // Subtle gap glow hint — guides the eye
        const gapGrad = ctx.createLinearGradient(bx, b.y, bx, b.y + BLOCK_H);
        gapGrad.addColorStop(0, 'rgba(96, 165, 250, 0.06)');
        gapGrad.addColorStop(1, 'rgba(96, 165, 250, 0.01)');
        ctx.fillStyle = gapGrad;
        ctx.fillRect(bx + 1, b.y, BLOCK_W - 2, BLOCK_H);
      } else {
        // Block gradient
        const blockGrad = ctx.createLinearGradient(bx, b.y, bx, b.y + BLOCK_H);
        blockGrad.addColorStop(0, '#e53e3e');
        blockGrad.addColorStop(1, '#7b0000');
        ctx.fillStyle = blockGrad;
        ctx.fillRect(bx + 1, b.y, BLOCK_W - 2, BLOCK_H);

        // Block highlight top edge
        ctx.fillStyle = 'rgba(255,180,180,0.25)';
        ctx.fillRect(bx + 1, b.y, BLOCK_W - 2, 2);

        // Block border
        ctx.strokeStyle = 'rgba(255,80,80,0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 1, b.y, BLOCK_W - 2, BLOCK_H);
      }
    });

    // Ship danger level
    const nearestBlockDist = gs.blocks
      .filter(b => !b.isGap && b.y > PLAYER_Y - 150 && b.y < PLAYER_Y)
      .reduce((min, b) => Math.min(min, PLAYER_Y - b.y), 150);
    const dangerLvl = Math.max(0, 100 - (nearestBlockDist / 150) * 100);

    // Draw ship (skip if game over)
    if (!gs.gameOver) {
      drawShip(ctx, gs.playerX, PLAYER_Y, dangerLvl);
    }

    // Draw particles
    gs.particles.forEach(p => {
      ctx.globalAlpha = p.life / 60;
      ctx.fillStyle = p.color;
      const sz = 2 + (1 - p.life / 60) * 3;
      ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
    });
    ctx.globalAlpha = 1;

    // Danger vignette overlay
    if (dangerLvl > 40) {
      const alpha = ((dangerLvl - 40) / 60) * 0.25;
      const vignette = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, HEIGHT * 0.4, WIDTH / 2, HEIGHT / 2, HEIGHT);
      vignette.addColorStop(0, 'transparent');
      vignette.addColorStop(1, `rgba(239,68,68,${alpha})`);
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    // Update display state every ~10 frames
    if (Math.round(time / 160) !== Math.round((time - dt) / 160)) {
      setDisplayScore(gs.score);
      setDisplaySpeed(gs.speed.toFixed(1));
    }

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  // Start / stop game loop
  useEffect(() => {
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [tick]);

  // Spawn initial row immediately
  useEffect(() => {
    spawnRow(stateRef.current);
    stateRef.current.lastRowY = -BLOCK_H;
  }, []);

  // Keyboard controls
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'a', 'A'].includes(e.key)) stateRef.current.keys.left = true;
      if (['ArrowRight', 'd', 'D'].includes(e.key)) stateRef.current.keys.right = true;
    };
    const up = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'a', 'A'].includes(e.key)) stateRef.current.keys.left = false;
      if (['ArrowRight', 'd', 'D'].includes(e.key)) stateRef.current.keys.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  // Mouse control
  useEffect(() => {
    const move = (e: MouseEvent) => {
      const canvas = canvasRef.current;
      if (!canvas || stateRef.current.gameOver) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left - PLAYER_W / 2;
      stateRef.current.playerX = Math.max(0, Math.min(WIDTH - PLAYER_W, x));
    };
    window.addEventListener('mousemove', move);
    return () => window.removeEventListener('mousemove', move);
  }, []);

  const restart = () => {
    stateRef.current = {
      playerX: WIDTH / 2 - PLAYER_W / 2,
      blocks: [],
      score: 0,
      gameOver: false,
      speed: 1.5,
      gapCol: Math.floor(COLS / 2) - 1,
      lastRowY: -200,
      keys: { left: false, right: false },
      lastId: 0,
      rowSpacing: 180,
      particles: [],
    };
    spawnRow(stateRef.current);
    stateRef.current.lastRowY = -BLOCK_H;
    setGameOver(false);
    setDisplayScore(0);
    setDisplaySpeed('1.5');
    lastTimeRef.current = 0;
    rafRef.current = requestAnimationFrame(tick);
  };

  return (
    <div className="flex flex-col items-center gap-5 mt-6">
      {/* Stats bar */}
      <div className="flex gap-10 text-zinc-400 font-mono text-sm uppercase tracking-widest">
        <div>Score <span className="text-white font-bold">{displayScore}</span></div>
        <div>Speed <span className="text-white font-bold">{displaySpeed}×</span></div>
      </div>

      {/* Game canvas */}
      <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-zinc-800 cursor-none"
        style={{ boxShadow: '0 0 40px rgba(96,165,250,0.08)' }}>
        <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} />

        {gameOver && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
            <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">you crashed</div>
            <h2 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-orange-400 tracking-tight">
              GAME OVER
            </h2>
            <div className="text-zinc-400 font-mono text-sm">Score: <span className="text-white">{displayScore}</span></div>
            <button
              onClick={restart}
              className="mt-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold rounded-full hover:from-blue-500 hover:to-blue-400 transition-all duration-200 shadow-lg shadow-blue-900/40 text-sm uppercase tracking-wider"
            >
              Try Again
            </button>
          </div>
        )}
      </div>

      <p className="text-zinc-600 text-[10px] font-mono uppercase tracking-widest text-center max-w-xs">
        Mouse or ← → Arrow Keys / A D to dodge · Navigate through the gap
      </p>
    </div>
  );
};

export default Dodger;
