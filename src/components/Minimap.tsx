import React from 'react';
import { GameHUDState } from '../game/data/types';
import { REGIONS } from '../game/data/regions';
import { INTERIORS } from '../game3d/data/interiors';

interface Props {
  hud: GameHUDState;
}

const TILE_COLOR: Record<number, string> = {
  0: '#4a7f42',
  1: '#558f4b',
  2: '#a6855d',
  3: '#8f897f',
  4: '#32592d',
  5: '#2d6c87',
  6: '#3f444a',
  7: '#c49b39',
  8: '#676e73',
  9: '#59554d',
  10: '#6f828f',
  11: '#b89428',
  12: '#b8c0c2',
  13: '#d0dce0',
  14: '#b8d6cf',
  15: '#bfd4e0',
  16: '#c4bdb4',
  17: '#8f6947',
  18: '#1b2c1d',
  19: '#445d66',
  20: '#31424a',
};

export const Minimap: React.FC<Props> = ({ hud }) => {
  // When inside an enterable house, show its spacious interior floorplan!
  if (hud.currentInteriorId && INTERIORS[hud.currentInteriorId]) {
    const intDef = INTERIORS[hud.currentInteriorId];
    const hw = intDef.width / 2;
    const hd = intDef.depth / 2;
    const deg = ((-hud.playerYaw * 180) / Math.PI) % 360;

    return (
      <div className="border-2 border-[#465e6e] bg-[#0f171f]/95 p-1.5 shadow-xl">
        <div className="mb-1 flex items-center justify-between px-0.5 text-[10px] text-[#bfd0d8]">
          <span>نقشه داخلی</span>
          <span className="text-[#f5c75d]">{intDef.rooms.length} بخش</span>
        </div>
        <svg
          width={138}
          height={116}
          viewBox={`${-hw - 0.5} ${-hd - 0.5} ${intDef.width + 1} ${intDef.depth + 1}`}
          className="block border border-[#2b3b47] bg-[#1a2229]"
        >
          {intDef.rooms.map((r) => (
            <rect
              key={r.label}
              x={r.x - r.w / 2}
              y={r.z - r.d / 2}
              width={r.w}
              height={r.d}
              fill="#2a353e"
              stroke="#516775"
              strokeWidth={0.18}
            />
          ))}
          {intDef.walls.map((w, i) => (
            <rect
              key={`w-${i}`}
              x={w.x - w.w / 2}
              y={w.z - w.d / 2}
              width={w.w}
              height={w.d}
              fill="#9aa9b3"
            />
          ))}
          {intDef.doors.map((d) => {
            const unlocked = d.lockedByFlag ? Boolean(hud.flags[d.lockedByFlag]) : true;
            if (unlocked) return null;
            return (
              <rect
                key={d.id}
                x={d.x - d.w / 2}
                y={d.z - d.d / 2}
                width={d.w}
                height={Math.max(0.35, d.d)}
                fill="#f59e0b"
              />
            );
          })}
          {intDef.interactables.map((it) => (
            <circle
              key={it.id}
              cx={it.x}
              cy={it.z}
              r={0.42}
              fill={
                it.kind === 'exit'
                  ? '#4ade80'
                  : it.kind === 'puzzle'
                    ? '#38bdf8'
                    : it.kind === 'pickup'
                      ? '#fbbf24'
                      : '#fef3c7'
              }
            />
          ))}
          <g transform={`translate(${hud.playerWorldX}, ${hud.playerWorldZ}) rotate(${deg})`}>
            <polygon points="0,-0.8 0.55,0.65 -0.55,0.65" fill="#ff8f40" stroke="#fff" strokeWidth={0.15} />
          </g>
        </svg>
      </div>
    );
  }

  const region = REGIONS[hud.regionId];
  if (!region) return null;

  const cell = 3.6;
  const width = Math.round(region.width * cell);
  const height = Math.round(region.height * cell);
  const questTarget =
    hud.activeQuest && hud.activeQuest.regionId === hud.regionId
      ? hud.activeQuest.targetMarker
      : null;
  const deg = ((-hud.playerYaw * 180) / Math.PI) % 360;

  return (
    <div className="border-2 border-[#465e6e] bg-[#0f171f]/95 p-1.5 shadow-xl">
      <div className="mb-1 flex items-center justify-between px-0.5 text-[10px] text-[#bfd0d8]">
        <span>نقشه منطقه {hud.regionIndex}</span>
        {hud.mapUpgraded && <span className="text-[#5eead4]">تقویت‌شده</span>}
      </div>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${region.width} ${region.height}`}
        className="block border border-[#2b3b47]"
      >
        {region.tiles.map((row, y) =>
          row.map((code, x) => (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={TILE_COLOR[code] ?? '#3b4a54'}
            />
          )),
        )}

        {region.buildings.map((b) => {
          const isDiscovered =
            b.enterableInteriorId && hud.discoveredHouses.includes(b.enterableInteriorId);
          return (
            <rect
              key={b.id}
              x={b.tileX}
              y={b.tileY}
              width={b.widthTiles}
              height={b.heightTiles}
              fill={isDiscovered ? '#1d4d3e' : '#2b211a'}
              stroke={b.enterableInteriorId ? '#f59e0b' : 'none'}
              strokeWidth={b.enterableInteriorId ? 0.28 : 0}
              opacity={0.85}
            />
          );
        })}

        {hud.npcPositions.map((n, i) => (
          <rect key={`npc-${i}`} x={n.x - 0.3} y={n.y - 0.3} width={1.4} height={1.4} fill="#38bdf8" />
        ))}

        {hud.mapUpgraded &&
          hud.interactableMarkers
            .filter((m) => m.kind === 'pickup' || m.kind === 'dossier' || m.kind === 'chest')
            .map((m, i) => (
              <rect key={`it-${i}`} x={m.x} y={m.y} width={1} height={1} fill="#fde047" />
            ))}
        {hud.infectedPositions.map((inf, i) =>
          hud.mapUpgraded || inf.alert ? (
            <rect
              key={`inf-${i}`}
              x={inf.x - 0.25}
              y={inf.y - 0.25}
              width={1.3}
              height={1.3}
              fill={inf.alert ? '#ef4444' : '#fb923c'}
            />
          ) : null,
        )}

        {questTarget && (
          <rect
            x={questTarget.x - 0.5}
            y={questTarget.y - 0.5}
            width={2}
            height={2}
            fill="none"
            stroke="#fbbf24"
            strokeWidth={0.6}
          />
        )}

        <g transform={`translate(${hud.playerTileX}, ${hud.playerTileY}) rotate(${deg})`}>
          <polygon
            points="0,-1.3 1.0,1.0 -1.0,1.0"
            fill="#ff8f40"
            stroke="#ffffff"
            strokeWidth={0.28}
          />
        </g>
      </svg>
    </div>
  );
};
