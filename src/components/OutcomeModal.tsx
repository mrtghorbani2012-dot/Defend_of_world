import React from 'react';
import { Home, RotateCcw, Trophy } from 'lucide-react';
import { PORTRAIT_ASSETS } from '../game/GameConfig';

interface Props {
  mode: 'GAME_OVER' | 'VICTORY';
  score: number;
  coins: number;
  completedCount: number;
  retriesLeft: number;
  maxRetries: number;
  onRetry: () => void;
  onRestart: () => void;
  onReturnMenu: () => void;
}

export const OutcomeModal: React.FC<Props> = ({
  mode,
  score,
  coins,
  completedCount,
  retriesLeft,
  maxRetries,
  onRetry,
  onRestart,
  onReturnMenu,
}) => {
  const isVictory = mode === 'VICTORY';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" dir="rtl">
      <div className="rpg-panel w-full max-w-lg p-6 text-center">
        <div className="mx-auto mb-4 h-20 w-20 overflow-hidden border-2 border-[#f2c45a]">
          <img
            src={isVictory ? PORTRAIT_ASSETS.doctor : PORTRAIT_ASSETS.infected}
            alt={isVictory ? 'دکتر راد' : 'شخصیت مبتلا'}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top"
          />
        </div>

        {isVictory ? (
          <>
            <div className="flex items-center justify-center gap-2 text-[#f5c75d]">
              <Trophy className="h-5 w-5" />
              <span className="text-xs font-bold">پایان فصل اول داستان</span>
            </div>
            <h2 className="mt-1 text-2xl font-extrabold text-[#faf3e3]">
              حقیقت در آزمایشگاه آشکار شد!
            </h2>
            <p className="mt-3 text-sm leading-7 text-[#cfdbe0]">
              داده‌های ترمینال مرکزی نشان می‌دهد این ویروس یک حادثه ساده در محله نبود؛ یک محموله ناشناخته دو هفته پیش از محدوده صنعتی به سوی برج قدیمی شهر ارسال شده و کلید ساخت درمان هنوز در دست همان گروه است...
            </p>
            <p className="mt-2 text-xs font-semibold text-[#f5d376]">
              دکتر راد لبخند می‌زند: «مأموریت ما تازه آغاز شده است!»
            </p>
          </>
        ) : (
          <>
            <h2 className="text-2xl font-extrabold text-[#ffaba6]">
              {retriesLeft > 0 ? 'تلاش دوباره از نقطه امن' : 'پایان فرصت‌های بازی'}
            </h2>
            <p className="mt-2 text-sm leading-7 text-[#cfdbe0]">
              {retriesLeft > 0
                ? `می‌توانید بدون از دست دادن مأموریت‌ها و معماهای حل‌شده ادامه دهید (فرصت باقی‌مانده: ${retriesLeft} از ${maxRetries}).`
                : 'تمامی فرصت‌های بازگشت در این دور به پایان رسید. می‌توانید بازی جدیدی آغاز کنید یا به منوی اصلی برگردید.'}
            </p>
          </>
        )}

        <div className="mt-5 flex items-center justify-center gap-4 border-y border-[#334654] py-3 text-xs text-[#d6e2e8] tabular-nums">
          <span>امتیاز کل: {score}</span>
          <span aria-hidden="true">·</span>
          <span>سکه‌ها: {coins}</span>
          <span aria-hidden="true">·</span>
          <span>مأموریت‌ها: {completedCount}/16</span>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {isVictory || retriesLeft <= 0 ? (
            <button
              onClick={onRestart}
              className="rpg-button flex items-center gap-2 border-2 border-[#f2c45a] bg-[#e86f2c] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#f27c38]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>شروع بازی جدید</span>
            </button>
          ) : (
            <button
              onClick={onRetry}
              className="rpg-button flex items-center gap-2 border-2 border-[#f2c45a] bg-[#e86f2c] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#f27c38]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>ادامه از نقطه امن</span>
            </button>
          )}
          <button
            onClick={onReturnMenu}
            className="rpg-button flex items-center gap-2 border border-[#465e6e] bg-[#1a2733] px-5 py-2.5 text-sm font-semibold text-[#dce6eb] hover:border-[#8fa8b8]"
          >
            <Home className="h-4 w-4" />
            <span>منوی اصلی</span>
          </button>
        </div>
      </div>
    </div>
  );
};
