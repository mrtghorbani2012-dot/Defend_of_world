import React from 'react';
import { X } from 'lucide-react';

interface Props {
  onClose: () => void;
}

const CONTROLS = [
  ['W / S / A / D یا جهت‌ها', 'حرکت روان دوبعدی در ۸ جهت'],
  ['Shift', 'دویدن سریع‌تر (احتمال دیده شدن بیشتر)'],
  ['Ctrl / C', 'خم شدن و مخفی‌کاری (کاهش دید مبتلایان)'],
  ['E / Enter / کلیک', 'گفتگو، ورود به خانه‌ها، بررسی یادداشت و تعامل'],
  ['F', 'روشن و خاموش کردن چراغ‌قوه (جهت‌گیری با موس)'],
  ['R', 'دریافت راهنمای رادیویی منطقه'],
  ['G', 'پرتاب زنگوله حواس‌پرتی'],
  ['I / Tab', 'باز و بسته کردن کیف تجهیزات'],
  ['Q', 'مشاهده دفترچه مأموریت‌ها'],
  ['M', 'نمایش یا پنهان‌کردن نقشه کوچک / داخلی'],
  ['H', 'نمایش راهنمای بازی'],
  ['Esc', 'بستن پنجره‌ها و توقف بازی'],
];

export const HelpModal: React.FC<Props> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/68 p-4" dir="rtl">
      <div className="rpg-panel w-full max-w-lg p-5">
        <div className="flex items-center justify-between border-b border-[#334654] pb-3">
          <h2 className="text-lg font-bold text-[#f7d881]">راهنمای کنترل‌ها و بازی</h2>
          <button
            onClick={onClose}
            className="rpg-button border border-[#465e6e] p-1 text-[#c7d6de] hover:text-white"
            aria-label="بستن راهنما"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-1.5 text-xs">
          {CONTROLS.map(([key, label]) => (
            <div
              key={key}
              className="flex items-center justify-between border-b border-[#243440] py-1.5"
            >
              <span className="text-[#dce6eb]">{label}</span>
              <kbd className="border border-[#54758a] bg-[#0f171f] px-2 py-0.5 font-mono text-[11px] font-bold text-[#f7d881]" dir="ltr">
                {key}
              </kbd>
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs leading-6 text-[#b4c6cf]">
          نکته: برای عبور از افراد مبتلا نیازی به درگیری مستقیم نیست؛ می‌توانید از کوچه‌ها و مسیرهای فرعی دور بزنید یا از زنگوله حواس‌پرتی و محافظ موقت استفاده کنید.
        </p>
      </div>
    </div>
  );
};
