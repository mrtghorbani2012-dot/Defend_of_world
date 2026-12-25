import React from 'react';
import { Check, Circle, X } from 'lucide-react';
import { GameHUDState } from '../game/data/types';

interface Props {
  hud: GameHUDState;
  onClose: () => void;
}

const TYPE_LABEL: Record<string, string> = {
  main: 'اصلی',
  side: 'فرعی',
  gather: 'جمع‌آوری',
  puzzle: 'معمایی',
  dialogue: 'گفت‌وگویی',
  quiz: 'آموزشی',
};

export const QuestPanel: React.FC<Props> = ({ hud, onClose }) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4" dir="rtl">
      <div className="rpg-panel flex max-h-[82vh] w-full max-w-xl flex-col p-5">
        <div className="flex items-center justify-between border-b border-[#334654] pb-3">
          <div>
            <h2 className="text-lg font-bold text-[#f7d881]">دفترچه مأموریت‌ها</h2>
            <div className="mt-0.5 text-xs text-[#9eb2bd]">
              {hud.regionName} · {hud.completedQuests.length} مأموریت تکمیل‌شده
            </div>
          </div>
          <button
            onClick={onClose}
            className="rpg-button border border-[#465e6e] p-1.5 text-[#c7d6de] hover:border-[#f2c45a] hover:text-white"
            aria-label="بستن مأموریت‌ها"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rpg-scroll mt-4 flex flex-col gap-2.5 overflow-y-auto pr-1">
          {hud.allRegionQuests.map((q) => {
            const done = hud.completedQuests.includes(q.id);
            const isActive = hud.activeQuest?.id === q.id;
            return (
              <div
                key={q.id}
                className={`border p-3 ${
                  isActive
                    ? 'border-[#f2c45a] bg-[#212b33]'
                    : done
                      ? 'border-[#2f6b53] bg-[#13241f]'
                      : 'border-[#334654] bg-[#152029]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {done ? (
                      <Check className="h-4 w-4 shrink-0 text-[#4ade80]" />
                    ) : (
                      <Circle
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isActive ? 'fill-[#f2c45a] text-[#f2c45a]' : 'text-[#5b7180]'
                        }`}
                      />
                    )}
                    <span className="text-sm font-bold text-[#eef4f6]">{q.title}</span>
                  </div>
                  <span className="text-[11px] text-[#b4c6cf]">
                    {TYPE_LABEL[q.type] ?? 'مأموریت'} · {q.rewardCoins} سکه
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[#b8c8d1]">{q.description}</p>
                {isActive && (
                  <div className="mt-1.5 text-xs font-semibold text-[#f7d881]">
                    هدف فعلی: {q.objectiveText}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
