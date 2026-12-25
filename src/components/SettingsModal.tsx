import React from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { GameHUDState } from '../game/data/types';

interface Props {
  hud: GameHUDState;
  onToggleMute: () => void;
  onChangeVolumes: (sfx: number, music: number) => void;
  onChangeDefaultRetries: (count: number) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<Props> = ({
  hud,
  onToggleMute,
  onChangeVolumes,
  onChangeDefaultRetries,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/68 p-4" dir="rtl">
      <div className="rpg-panel w-full max-w-md p-5">
        <div className="flex items-center justify-between border-b border-[#334654] pb-3">
          <h2 className="text-lg font-bold text-[#f7d881]">تنظیمات بازی و صدا</h2>
          <button
            onClick={onClose}
            className="rpg-button border border-[#465e6e] p-1 text-[#c7d6de] hover:text-white"
            aria-label="بستن تنظیمات"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#e6eef0]">وضعیت کل صداها</span>
            <button
              onClick={onToggleMute}
              className={`rpg-button flex items-center gap-2 border px-4 py-1.5 text-xs font-bold ${
                hud.muted
                  ? 'border-[#d96c5a] bg-[#361c18] text-[#ffd4cc]'
                  : 'border-[#4fb38c] bg-[#16362d] text-[#c7f5e1]'
              }`}
            >
              {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              <span>{hud.muted ? 'بی‌صدا' : 'فعال'}</span>
            </button>
          </div>

          <label className="flex flex-col gap-2">
            <div className="flex justify-between text-xs text-[#c5d4dc]">
              <span>صدای جلوه‌ها و قدم‌ها</span>
              <span className="tabular-nums">{Math.round(hud.soundVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={hud.soundVolume}
              onChange={(e) => onChangeVolumes(parseFloat(e.target.value), hud.musicVolume)}
              className="accent-[#e86f2c]"
            />
          </label>

          <label className="flex flex-col gap-2">
            <div className="flex justify-between text-xs text-[#c5d4dc]">
              <span>موسیقی آرام مناطق</span>
              <span className="tabular-nums">{Math.round(hud.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={0.6}
              step={0.02}
              value={hud.musicVolume}
              onChange={(e) => onChangeVolumes(hud.soundVolume, parseFloat(e.target.value))}
              className="accent-[#1f7a8c]"
            />
          </label>

          <div className="flex flex-col gap-2 border-t border-[#2a3b47] pt-4">
            <div className="flex justify-between text-xs text-[#c5d4dc]">
              <span>تعداد فرصت‌های بازگشت پس از شکست</span>
              <span className="font-bold text-[#7dd3fc] tabular-nums">
                {hud.defaultRetriesConfig} فرصت
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onChangeDefaultRetries(n)}
                  className={`rpg-button border py-1.5 text-xs font-bold tabular-nums ${
                    hud.defaultRetriesConfig === n
                      ? 'border-[#f2c45a] bg-[#e86f2c] text-white'
                      : 'border-[#465e6e] bg-[#142029] text-[#cbd8df] hover:border-[#f2c45a]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
