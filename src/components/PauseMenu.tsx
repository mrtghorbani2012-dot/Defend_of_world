import React from 'react';
import { Home, Play, Save, Settings } from 'lucide-react';

interface Props {
  onResume: () => void;
  onSave: () => void;
  onSettings: () => void;
  onReturnMenu: () => void;
}

export const PauseMenu: React.FC<Props> = ({ onResume, onSave, onSettings, onReturnMenu }) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/62 p-4" dir="rtl">
      <div className="rpg-panel w-full max-w-sm p-6 text-center">
        <h2 className="text-2xl font-extrabold text-[#f7d881]">توقف بازی</h2>
        <p className="mt-1 text-xs text-[#9eb2bd]">پیشرفت خود را ذخیره کنید یا به ماجرا ادامه دهید.</p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            onClick={onResume}
            className="rpg-button flex items-center justify-center gap-2 border-2 border-[#f2c45a] bg-[#e86f2c] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#f27c38]"
          >
            <Play className="h-4 w-4" />
            <span>ادامه بازی</span>
          </button>
          <button
            onClick={onSave}
            className="rpg-button flex items-center justify-center gap-2 border border-[#4fb38c] bg-[#17362d] px-5 py-2.5 text-sm font-semibold text-[#c7f5e1] hover:bg-[#204a3d]"
          >
            <Save className="h-4 w-4" />
            <span>ذخیره بازی</span>
          </button>
          <button
            onClick={onSettings}
            className="rpg-button flex items-center justify-center gap-2 border border-[#465e6e] bg-[#17232d] px-5 py-2.5 text-sm font-semibold text-[#dce6eb] hover:border-[#8fa8b8]"
          >
            <Settings className="h-4 w-4" />
            <span>تنظیمات</span>
          </button>
          <button
            onClick={onReturnMenu}
            className="rpg-button flex items-center justify-center gap-2 border border-[#5c4040] bg-[#261a1a] px-5 py-2.5 text-sm font-semibold text-[#f5ccc8] hover:border-[#d9736a]"
          >
            <Home className="h-4 w-4" />
            <span>بازگشت به منوی اصلی</span>
          </button>
        </div>
      </div>
    </div>
  );
};
