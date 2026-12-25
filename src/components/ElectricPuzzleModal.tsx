import React, { useMemo, useState } from 'react';
import { Zap, X } from 'lucide-react';

interface Props {
  onSolved: () => void;
  onClose: () => void;
}

/**
 * Tile types describe base openings [top, right, bottom, left] when rotation === 0:
 * - 'line': top + bottom (vertical)
 * - 'corner': top + right
 */
interface CircuitTile {
  kind: 'line' | 'corner';
  rot: number; // 0, 1, 2, 3 (x90 deg clockwise)
}

function getPorts(tile: CircuitTile): [boolean, boolean, boolean, boolean] {
  const base: [boolean, boolean, boolean, boolean] =
    tile.kind === 'line' ? [true, false, true, false] : [true, true, false, false];
  // Rotate clockwise by tile.rot
  const r = ((tile.rot % 4) + 4) % 4;
  return [
    base[(4 - r) % 4],
    base[(5 - r) % 4],
    base[(6 - r) % 4],
    base[(7 - r) % 4],
  ];
}

/**
 * Solvable 3x3 electric circuit connecting Entry at (0,1) LEFT -> Exit at (2,1) RIGHT.
 * Player clicks tiles to rotate wires until power reaches the output!
 */
export const ElectricPuzzleModal: React.FC<Props> = ({ onSolved, onClose }) => {
  const [tiles, setTiles] = useState<CircuitTile[]>([
    { kind: 'corner', rot: 2 }, { kind: 'line', rot: 0 },   { kind: 'corner', rot: 1 },
    { kind: 'line', rot: 0 },   { kind: 'line', rot: 0 },   { kind: 'line', rot: 0 },
    { kind: 'corner', rot: 1 }, { kind: 'line', rot: 0 },   { kind: 'corner', rot: 0 },
  ]);

  const poweredSet = useMemo(() => {
    const visited = new Set<string>();
    const queue: Array<[number, number]> = [];
    // Entry is left side of (0,1)
    if (getPorts(tiles[3])[3]) {
      visited.add('0,1');
      queue.push([0, 1]);
    }
    while (queue.length > 0) {
      const [cx, cy] = queue.shift()!;
      const cur = tiles[cy * 3 + cx];
      const ports = getPorts(cur);
      const neighbors: Array<[number, number, number, number]> = [
        [cx, cy - 1, 0, 2],
        [cx + 1, cy, 1, 3],
        [cx, cy + 1, 2, 0],
        [cx - 1, cy, 3, 1],
      ];
      for (const [nx, ny, outDir, inDir] of neighbors) {
        if (nx < 0 || nx > 2 || ny < 0 || ny > 2) continue;
        if (!ports[outDir]) continue;
        const nKey = `${nx},${ny}`;
        if (visited.has(nKey)) continue;
        if (getPorts(tiles[ny * 3 + nx])[inDir]) {
          visited.add(nKey);
          queue.push([nx, ny]);
        }
      }
    }
    return visited;
  }, [tiles]);

  const isComplete = poweredSet.has('2,1') && getPorts(tiles[5])[1];

  const rotateTile = (idx: number) => {
    if (isComplete) return;
    setTiles((prev) =>
      prev.map((t, i) => (i === idx ? { ...t, rot: (t.rot + 1) % 4 } : t)),
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4" dir="rtl">
      <div className="rpg-panel w-full max-w-md p-5">
        <div className="flex items-center justify-between border-b border-[#334654] pb-3">
          <div className="flex items-center gap-2 text-[#f7d881]">
            <Zap className="h-5 w-5" />
            <h2 className="text-base font-bold">معمای تابلو برق صنعتی</h2>
          </div>
          <button
            onClick={onClose}
            className="rpg-button border border-[#465e6e] p-1 text-[#b8c8d1] hover:text-white"
            aria-label="بستن"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-6 text-[#bdd0d9]">
          روی هر قطعه کلیک کنید تا بچرخد و مسیر برق را از ورودی زرد (سمت چپ) به خروجی سبز (سمت راست) متصل کنید.
        </p>

        <div className="mt-5 flex items-center justify-center gap-2" dir="ltr">
          <div className="flex h-10 w-10 items-center justify-center border border-[#f5c75d] bg-[#3b3014] text-xs font-bold text-[#fde68a]">
            IN
          </div>

          <div className="grid grid-cols-3 gap-1.5 bg-[#0f171f] p-2 border-2 border-[#3b4e5c]">
            {tiles.map((tile, idx) => {
              const x = idx % 3;
              const y = Math.floor(idx / 3);
              const powered = poweredSet.has(`${x},${y}`);
              const [top, right, bottom, left] = getPorts(tile);
              const wireColor = powered ? '#facc15' : '#64748b';
              return (
                <button
                  key={idx}
                  onClick={() => rotateTile(idx)}
                  className={`rpg-button relative h-20 w-20 border-2 ${
                    powered
                      ? 'border-[#eab308] bg-[#1e2618]'
                      : 'border-[#334654] bg-[#17212b] hover:border-[#7892a3]'
                  }`}
                  aria-label="چرخاندن قطعه مدار"
                >
                  <svg viewBox="0 0 60 60" className="h-full w-full">
                    <circle cx="30" cy="30" r="6" fill={wireColor} />
                    {top && <rect x="26" y="0" width="8" height="30" fill={wireColor} />}
                    {right && <rect x="30" y="26" width="30" height="8" fill={wireColor} />}
                    {bottom && <rect x="26" y="30" width="8" height="30" fill={wireColor} />}
                    {left && <rect x="0" y="26" width="30" height="8" fill={wireColor} />}
                  </svg>
                </button>
              );
            })}
          </div>

          <div
            className={`flex h-10 w-10 items-center justify-center border text-xs font-bold ${
              isComplete
                ? 'border-[#4ade80] bg-[#143b28] text-[#bbf7d0]'
                : 'border-[#475569] bg-[#1e293b] text-[#94a3b8]'
            }`}
          >
            OUT
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <span className="text-xs font-semibold text-[#cbd5e1]">
            {isComplete ? 'مدار برق با موفقیت وصل شد!' : 'در حال تنظیم اتصالات...'}
          </span>
          {isComplete && (
            <button
              onClick={onSolved}
              className="rpg-button border-2 border-[#4ade80] bg-[#1b5239] px-5 py-2 text-xs font-bold text-white hover:bg-[#246b4b]"
            >
              راه‌اندازی ژنراتور
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
