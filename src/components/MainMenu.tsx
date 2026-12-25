import React from 'react';
import { BookOpen, Play, RotateCcw, Settings, LogOut } from 'lucide-react';
import { PORTRAIT_ASSETS } from '../game/GameConfig';
import { GameHUDState } from '../game/data/types';

interface Props {
  hud: GameHUDState;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onExit: () => void;
}

export const MainMenu: React.FC<Props> = ({
  hud,
  onStartNew,
  onContinue,
  onOpenSettings,
  onOpenHelp,
  onExit,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-stretch overflow-hidden bg-[#0e1419]"
      dir="rtl"
    >
      {/* Full-viewport crisp HD 2D key art */}
      <img
        src={PORTRAIT_ASSETS.titleKeyArt}
        alt="منظره بازی دوبعدی دفاع از جهان دانش"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-left"
      />
      {/* Measured scrim keeping calm right negative space legible with >= 4.5:1 contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(270deg, rgba(11,17,23,0.92) 0%, rgba(11,17,23,0.74) 36%, rgba(11,17,23,0.18) 68%, rgba(11,17,23,0.32) 100%)',
        }}
      />

      {/* Right-aligned Title & Controls anchor */}
      <div className="relative z-10 flex w-full max-w-xl flex-col justify-center px-10 py-10 md:px-14">
        <div className="mb-8">
          <div className="mb-3 flex items-center gap-2 text-xs font-medium text-[#f0c778]">
            <span>ماجراجویی و بقا · دوبعدی باکیفیت بالا</span>
            <span aria-hidden="true">·</span>
            <span>سه منطقه و خانه‌های قابل ورود</span>
          </div>

          <div className="flex items-center gap-4">
            <svg
              width="52"
              height="52"
              viewBox="0 0 32 32"
              className="shrink-0"
              aria-hidden="true"
            >
              <rect x="2" y="2" width="28" height="28" rx="6" fill="#17242e" stroke="#e5a93c" strokeWidth="2" />
              <path d="M16 5 L25 9 L23 20 L16 26 L9 20 L7 9 Z" fill="#1f7a8c" stroke="#f5d07a" strokeWidth="1.5" />
              <rect x="13" y="10" width="6" height="10" fill="#f7ebd2" />
              <rect x="15" y="10" width="2" height="10" fill="#e86f2c" />
              <rect x="12" y="21" width="8" height="2" fill="#f5d07a" />
            </svg>
            <h1
              className="text-4xl font-extrabold leading-tight text-[#faf3e3] md:text-5xl"
              style={{ textShadow: '0 4px 18px rgba(0,0,0,0.65)' }}
            >
              دفاع از جهان دانش
            </h1>
          </div>

          <p className="mt-4 max-w-md text-sm leading-7 text-[#cfd9de]">
            در شهری که ویروسی ناشناخته رفتار مردم را دگرگون کرده، با نمای دوبعدی از بالا و جزئیات بالا وارد خانه‌ها و تأسیسات شوید، معماها را حل کنید و حقیقت آزمایشگاه مرکزی را آشکار سازید.
          </p>
        </div>

        {/* Clean Action Stack */}
        <div className="flex max-w-xs flex-col gap-3">
          {hud.hasSave ? (
            <>
              <button
                onClick={onContinue}
                className="rpg-button flex w-full items-center justify-center gap-2.5 border-2 border-[#f2c45a] bg-[#e86f2c] px-6 py-3 text-base font-bold text-[#fff8ee] shadow-lg hover:bg-[#f27c38] whitespace-nowrap"
              >
                <Play className="h-5 w-5" />
                <span>ادامه بازی</span>
              </button>
              <button
                onClick={onStartNew}
                className="rpg-button flex w-full items-center justify-center gap-2.5 border-2 border-[#5c788a] bg-[#1a2733]/90 px-6 py-2.5 text-sm font-semibold text-[#eef3f5] hover:border-[#f2c45a] hover:bg-[#233442] whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                <span>شروع بازی جدید</span>
              </button>
            </>
          ) : (
            <button
              onClick={onStartNew}
              className="rpg-button flex w-full items-center justify-center gap-2.5 border-2 border-[#f2c45a] bg-[#e86f2c] px-6 py-3 text-base font-bold text-[#fff8ee] shadow-lg hover:bg-[#f27c38] whitespace-nowrap"
            >
              <Play className="h-5 w-5" />
              <span>شروع بازی</span>
            </button>
          )}

          <div className="mt-1 grid grid-cols-3 gap-2">
            <button
              onClick={onOpenSettings}
              className="rpg-button flex items-center justify-center gap-1.5 border border-[#445968] bg-[#141f29]/90 px-3 py-2 text-xs font-medium text-[#d5e0e6] hover:border-[#8fa8b8] hover:text-white whitespace-nowrap"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>تنظیمات</span>
            </button>
            <button
              onClick={onOpenHelp}
              className="rpg-button flex items-center justify-center gap-1.5 border border-[#445968] bg-[#141f29]/90 px-3 py-2 text-xs font-medium text-[#d5e0e6] hover:border-[#8fa8b8] hover:text-white whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>راهنما</span>
            </button>
            <button
              onClick={onExit}
              className="rpg-button flex items-center justify-center gap-1.5 border border-[#445968] bg-[#141f29]/90 px-3 py-2 text-xs font-medium text-[#d5e0e6] hover:border-[#c96a5b] hover:text-[#ffd6cf] whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>

        {/* Single flat 2D control hint line */}
        <div className="mt-8 flex flex-wrap items-center gap-2.5 text-xs text-[#a7bac4]">
          <span>WASD / جهت‌ها: حرکت</span>
          <span aria-hidden="true">·</span>
          <span>Shift: دویدن</span>
          <span aria-hidden="true">·</span>
          <span>Ctrl: خم شدن</span>
          <span aria-hidden="true">·</span>
          <span>E: تعامل</span>
          <span aria-hidden="true">·</span>
          <span>F: چراغ‌قوه</span>
          <span aria-hidden="true">·</span>
          <span>Esc: منو</span>
        </div>
      </div>
    </div>
  );
};
