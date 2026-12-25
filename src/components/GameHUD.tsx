import React from 'react';
import {
  Backpack,
  Bell,
  Coins,
  Compass,
  Flashlight,
  HelpCircle,
  Heart,
  Map,
  Pause,
  Radio,
  RotateCcw,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameHUDState } from '../game/data/types';
import { PORTRAIT_ASSETS } from '../game/GameConfig';
import { Minimap } from './Minimap';

interface Props {
  hud: GameHUDState;
  onToggleInventory: () => void;
  onToggleQuests: () => void;
  onToggleMinimap: () => void;
  onToggleHelp: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onUseDecoy: () => void;
  onToggleFlashlight: () => void;
  onToggleRadio: () => void;
}

export const GameHUD: React.FC<Props> = ({
  hud,
  onToggleInventory,
  onToggleQuests,
  onToggleMinimap,
  onToggleHelp,
  onToggleMute,
  onPause,
  onUseDecoy,
  onToggleFlashlight,
  onToggleRadio,
}) => {
  const fullHearts = Math.ceil(hud.maxHp / 2);
  const decoyCount = hud.inventory.find((s) => s.itemId === 'decoy_chime')?.quantity ?? 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3" dir="rtl">
      {/* TOP PERIMETER BAR */}
      <div className="flex items-start justify-between gap-3">
        {/* Top Right: Protagonist Portrait, Hearts, Retries, Shield, Coins */}
        <div className="pointer-events-auto flex items-center gap-3 border-2 border-[#465e6e] bg-[#121c24]/92 px-3 py-2 shadow-lg">
          <div className="h-12 w-12 shrink-0 overflow-hidden border-2 border-[#e5a93c] bg-[#1d2d3a]">
            <img
              src={PORTRAIT_ASSETS.player}
              alt="تصویر شخصیت اصلی"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1" aria-label={`سلامتی ${hud.hp} از ${hud.maxHp}`}>
                {Array.from({ length: fullHearts }).map((_, idx) => {
                  const heartHp = hud.hp - idx * 2;
                  const fillState = heartHp >= 2 ? 'full' : heartHp === 1 ? 'half' : 'empty';
                  return (
                    <Heart
                      key={idx}
                      className={`h-4 w-4 ${
                        fillState === 'full'
                          ? 'fill-[#e05252] text-[#ff9191]'
                          : fillState === 'half'
                            ? 'fill-[#e05252]/55 text-[#ff9191]'
                            : 'fill-[#28333c] text-[#4e5f6b]'
                      }`}
                    />
                  );
                })}
                <span className="mr-1 text-xs font-bold text-[#e6eef0] tabular-nums">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>
              <span aria-hidden="true" className="text-[#4a6270]">·</span>
              <div
                className="flex items-center gap-1 text-xs font-bold text-[#7dd3fc] tabular-nums"
                title="فرصت‌های بازگشت از نقطه امن در صورت شکست"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>فرصت: {hud.retriesLeft}/{hud.maxRetries}</span>
              </div>
              <span aria-hidden="true" className="text-[#4a6270]">·</span>
              <div className="flex items-center gap-1 text-xs font-bold text-[#f5c75d] tabular-nums">
                <Coins className="h-4 w-4 text-[#f5c75d]" />
                <span>{hud.coins}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#b4c6cf]">
              <span className="font-semibold text-[#d7e5eb]">
                {hud.currentInteriorName ?? hud.regionName}
              </span>
              {hud.crouching && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#86efac]">مخفی‌کاری</span>
                </>
              )}
              {hud.sprinting && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#fde047]">دویدن</span>
                </>
              )}
              {hud.shieldRemaining > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="flex items-center gap-1 font-bold text-[#5eead4] tabular-nums">
                    <Shield className="h-3 w-3" />
                    محافظ {hud.shieldRemaining}ث
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Top Left: Compact Action Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            onClick={onToggleFlashlight}
            title="چراغ‌قوه (F)"
            className={`rpg-button flex items-center gap-1 border px-2.5 py-2 text-xs font-medium whitespace-nowrap ${
              hud.flashlightOn
                ? 'border-[#f2c45a] bg-[#3a2d12]/95 text-[#fde68a]'
                : 'border-[#465e6e] bg-[#121c24]/92 text-[#e3ecef] hover:border-[#f2c45a]'
            }`}
          >
            <Flashlight className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onToggleRadio}
            title="رادیو راهنما (R)"
            className={`rpg-button flex items-center gap-1 border px-2.5 py-2 text-xs font-medium whitespace-nowrap ${
              hud.radioMessage
                ? 'border-[#4ade80] bg-[#122e1f]/95 text-[#bbf7d0]'
                : 'border-[#465e6e] bg-[#121c24]/92 text-[#e3ecef] hover:border-[#4ade80]'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
          </button>
          {decoyCount > 0 && (
            <button
              onClick={onUseDecoy}
              disabled={hud.decoyCooldown > 0}
              title="استفاده از زنگوله حواس‌پرتی (کلید G)"
              className="rpg-button flex items-center gap-1.5 border border-[#735e2e] bg-[#1e1a12]/92 px-2.5 py-2 text-xs font-semibold text-[#f5d376] hover:border-[#f2c45a] disabled:opacity-50 whitespace-nowrap"
            >
              <Bell className="h-3.5 w-3.5" />
              <span className="tabular-nums">
                {hud.decoyCooldown > 0 ? `${hud.decoyCooldown}ث` : `${decoyCount}`}
              </span>
            </button>
          )}
          <button
            onClick={onToggleInventory}
            title="کیف تجهیزات (I)"
            className="rpg-button flex items-center gap-1.5 border border-[#465e6e] bg-[#121c24]/92 px-2.5 py-2 text-xs font-medium text-[#e3ecef] hover:border-[#f2c45a] whitespace-nowrap"
          >
            <Backpack className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">کیف</span>
          </button>
          <button
            onClick={onToggleQuests}
            title="مأموریت‌ها (Q)"
            className="rpg-button flex items-center gap-1.5 border border-[#465e6e] bg-[#121c24]/92 px-2.5 py-2 text-xs font-medium text-[#e3ecef] hover:border-[#f2c45a] whitespace-nowrap"
          >
            <Compass className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">مأموریت‌ها</span>
          </button>
          <button
            onClick={onToggleMinimap}
            title="نمایش نقشه (M)"
            className="rpg-button flex items-center gap-1.5 border border-[#465e6e] bg-[#121c24]/92 px-2.5 py-2 text-xs font-medium text-[#e3ecef] hover:border-[#f2c45a] whitespace-nowrap"
          >
            <Map className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onToggleHelp}
            title="راهنمای کنترل (H)"
            className="rpg-button flex items-center justify-center border border-[#465e6e] bg-[#121c24]/92 p-2 text-[#e3ecef] hover:border-[#f2c45a]"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onToggleMute}
            title={hud.muted ? 'فعال کردن صدا' : 'قطع صدا'}
            className="rpg-button flex items-center justify-center border border-[#465e6e] bg-[#121c24]/92 p-2 text-[#e3ecef] hover:border-[#f2c45a]"
          >
            {hud.muted ? <VolumeX className="h-3.5 w-3.5 text-[#ef8a8a]" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button
            onClick={onPause}
            title="توقف و منو (Esc)"
            className="rpg-button flex items-center justify-center border border-[#465e6e] bg-[#121c24]/92 p-2 text-[#e3ecef] hover:border-[#f2c45a]"
          >
            <Pause className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* CENTER-TOP REGION BANNER, RADIO & TOAST */}
      <div className="pointer-events-none flex flex-col items-center gap-2">
        {hud.regionBanner && (
          <div
            key={hud.regionBanner.id}
            className="region-banner-anim border-2 border-[#e5a93c] bg-[#101922]/94 px-8 py-3 text-center shadow-2xl"
          >
            <div className="text-lg font-extrabold text-[#f7d881]">{hud.regionBanner.title}</div>
            <div className="mt-0.5 text-xs text-[#c5d4dc]">{hud.regionBanner.subtitle}</div>
          </div>
        )}
        {hud.radioMessage && (
          <div className="flex max-w-lg items-center gap-2 border border-[#4ade80]/50 bg-[#0d2218]/94 px-4 py-2 text-xs text-[#d1fae5] shadow-lg">
            <Radio className="h-4 w-4 shrink-0 text-[#4ade80]" />
            <span>{hud.radioMessage}</span>
          </div>
        )}
        {hud.toast && (
          <div
            key={hud.toast.id}
            className={`border px-4 py-1.5 text-xs font-semibold shadow-lg ${
              hud.toast.tone === 'success'
                ? 'border-[#3fa87a] bg-[#122620]/95 text-[#c7f5df]'
                : hud.toast.tone === 'warn'
                  ? 'border-[#d96c5a] bg-[#2a1715]/95 text-[#ffd9d2]'
                  : 'border-[#54758a] bg-[#13202b]/95 text-[#dde8ed]'
            }`}
          >
            {hud.toast.text}
          </div>
        )}
      </div>

      {/* BOTTOM PERIMETER: Active Quest, Nearby Prompt, Minimap */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom Right: Current Quest Mini-Tracker */}
        <div className="pointer-events-auto flex max-w-xs flex-col gap-1.5">
          {hud.activeQuest && (
            <button
              onClick={onToggleQuests}
              className="rpg-button border border-[#465e6e] bg-[#121c24]/92 px-3 py-2 text-right hover:border-[#f2c45a]"
            >
              <div className="text-[11px] font-bold text-[#f2c45a]">
                مأموریت فعال: {hud.activeQuest.title}
              </div>
              <div className="mt-0.5 text-[11px] leading-5 text-[#cedae0]">
                {hud.activeQuest.objectiveText}
              </div>
            </button>
          )}
          <div className="text-[10px] text-[#bfd0d8]">
            WASD / جهت‌ها: حرکت · Shift: دویدن · Ctrl: مخفی‌کاری · E: تعامل · F: چراغ‌قوه · R: رادیو
          </div>
        </div>

        {/* Center Bottom: Interaction Prompt */}
        {hud.nearbyPrompt && (
          <div className="pointer-events-none border-2 border-[#f2c45a] bg-[#17212b]/95 px-4 py-1.5 text-xs font-bold text-[#ffe6a3] shadow-lg">
            {hud.nearbyPrompt}
          </div>
        )}

        {/* Bottom Left: Minimap / Interior Floorplan */}
        <div className="pointer-events-auto shrink-0">
          {hud.showMinimap && <Minimap hud={hud} />}
        </div>
      </div>
    </div>
  );
};
