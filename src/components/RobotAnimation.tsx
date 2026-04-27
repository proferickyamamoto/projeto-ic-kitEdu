import { useState, useEffect, useCallback } from 'react';
import { CommandType, COMMAND_ICONS } from '@/types';

interface RobotAnimationProps {
  steps: { command: CommandType }[];
  onComplete?: () => void;
}

// Grid-based robot animation: robot moves on a 7x7 grid
const GRID_SIZE = 7;
const CELL_PX = 40;
const CANVAS = GRID_SIZE * CELL_PX;

type Direction = 'up' | 'down' | 'left' | 'right';

const dirMap: Record<CommandType, Direction> = {
  FWD: 'up', BACK: 'down', LEFT: 'left', RIGHT: 'right',
};

const delta: Record<Direction, [number, number]> = {
  up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0],
};

const rotationDeg: Record<Direction, number> = {
  up: 0, down: 180, left: -90, right: 90,
};

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/** Lightweight animated robot preview */
const RobotAnimation = ({ steps, onComplete }: RobotAnimationProps) => {
  const startX = Math.floor(GRID_SIZE / 2);
  const startY = Math.floor(GRID_SIZE / 2);

  const [pos, setPos] = useState({ x: startX, y: startY });
  const [dir, setDir] = useState<Direction>('up');
  const [stepIdx, setStepIdx] = useState(-1);
  const [trail, setTrail] = useState<{ x: number; y: number }[]>([]);
  const [playing, setPlaying] = useState(false);

  const reset = useCallback(() => {
    setPos({ x: startX, y: startY });
    setDir('up');
    setStepIdx(-1);
    setTrail([]);
    setPlaying(false);
  }, [startX, startY]);

  // Advance one step at a time
  useEffect(() => {
    if (!playing || stepIdx >= steps.length) return;

    const timer = setTimeout(() => {
      if (stepIdx === -1) {
        setStepIdx(0);
        return;
      }
      const cmd = steps[stepIdx].command;
      const d = dirMap[cmd];
      setDir(d);
      setPos(prev => {
        const nx = clamp(prev.x + delta[d][0], 0, GRID_SIZE - 1);
        const ny = clamp(prev.y + delta[d][1], 0, GRID_SIZE - 1);
        setTrail(t => [...t, prev]);
        return { x: nx, y: ny };
      });
      if (stepIdx + 1 >= steps.length) {
        setPlaying(false);
        onComplete?.();
      }
      setStepIdx(s => s + 1);
    }, 600);

    return () => clearTimeout(timer);
  }, [playing, stepIdx, steps, onComplete]);

  const play = () => { reset(); setPlaying(true); };

  const currentCmd = stepIdx >= 0 && stepIdx < steps.length ? steps[stepIdx] : null;

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Grid */}
      <div
        className="relative rounded-xl border-2 overflow-hidden"
        style={{
          width: CANVAS, height: CANVAS,
          borderColor: 'hsl(var(--board-border))',
          background: 'hsl(var(--board-bg))',
        }}
      >
        {/* Grid lines */}
        {Array.from({ length: GRID_SIZE - 1 }).map((_, i) => (
          <div key={`h${i}`}>
            <div className="absolute" style={{ left: 0, right: 0, top: (i + 1) * CELL_PX, height: 1, background: 'hsl(var(--board-dot) / 0.2)' }} />
            <div className="absolute" style={{ top: 0, bottom: 0, left: (i + 1) * CELL_PX, width: 1, background: 'hsl(var(--board-dot) / 0.2)' }} />
          </div>
        ))}

        {/* Trail */}
        {trail.map((t, i) => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              width: 8, height: 8,
              left: t.x * CELL_PX + CELL_PX / 2 - 4,
              top: t.y * CELL_PX + CELL_PX / 2 - 4,
              background: 'hsl(var(--robot-green) / 0.4)',
            }}
          />
        ))}

        {/* Robot */}
        <div
          className="absolute flex items-center justify-center transition-all duration-500 ease-in-out"
          style={{
            width: CELL_PX - 4, height: CELL_PX - 4,
            left: pos.x * CELL_PX + 2,
            top: pos.y * CELL_PX + 2,
            transform: `rotate(${rotationDeg[dir]}deg)`,
          }}
        >
          <span className="text-2xl">🤖</span>
        </div>
      </div>

      {/* Current step indicator */}
      <div className="flex items-center gap-2 text-sm text-foreground/70">
        {currentCmd ? (
          <>
            <span>Step {stepIdx + 1}/{steps.length}:</span>
            <span className="font-bold">{COMMAND_ICONS[currentCmd.command]} {currentCmd.command}</span>
          </>
        ) : (
          <span>{stepIdx >= steps.length ? '✅ Complete!' : 'Press Play to start'}</span>
        )}
      </div>

      {/* Controls */}
      <button
        onClick={play}
        className="rounded-xl px-6 py-2 text-sm font-bold text-primary-foreground transition-all active:scale-95"
        style={{ background: 'hsl(var(--robot-green))' }}
      >
        {stepIdx >= steps.length ? '🔄 Replay' : '▶️ Play'}
      </button>
    </div>
  );
};

export default RobotAnimation;
