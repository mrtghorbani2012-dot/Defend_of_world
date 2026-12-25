import React from 'react';
import { CheckCircle2, Gift } from 'lucide-react';
import { DialogueNode, DialogueOption, InventorySlot } from '../game/data/types';
import { PORTRAIT_ASSETS } from '../game/GameConfig';
import { DialogueSystem } from '../game/systems/DialogueSystem';
import { HELPER_SUPPORT_CATALOG } from '../game/HelperSupportManager';

interface Props {
  node: DialogueNode;
  npcId?: string;
  flags: Record<string, boolean>;
  inventory: InventorySlot[];
  helperSupportUsed: Record<string, boolean>;
  onSelect: (opt: DialogueOption) => void;
  onClose: () => void;
}

export const DialogueBox: React.FC<Props> = ({
  node,
  npcId,
  flags,
  inventory,
  helperSupportUsed,
  onSelect,
  onClose,
}) => {
  const options = DialogueSystem.filterOptions(node, flags, inventory);
  const portraitSrc =
    node.portraitKey && PORTRAIT_ASSETS[node.portraitKey]
      ? PORTRAIT_ASSETS[node.portraitKey]
      : PORTRAIT_ASSETS.player;

  const supportCfg = npcId ? HELPER_SUPPORT_CATALOG[npcId] : undefined;
  const supportUsed = npcId ? Boolean(helperSupportUsed[npcId]) : false;

  return (
    <div className="fixed inset-x-0 bottom-5 z-40 flex justify-center px-4" dir="rtl">
      <div className="rpg-panel flex w-full max-w-3xl flex-col gap-4 p-4 sm:flex-row sm:items-start">
        {/* NPC Portrait */}
        <div className="flex shrink-0 items-center gap-3 sm:flex-col">
          <div className="h-20 w-20 overflow-hidden border-2 border-[#e5a93c] bg-[#1a2630] sm:h-24 sm:w-24">
            <img
              src={portraitSrc}
              alt={node.speaker}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top"
            />
          </div>
          <button
            onClick={onClose}
            className="text-[11px] text-[#9eb2bd] underline-offset-4 hover:text-white hover:underline sm:hidden"
          >
            بستن
          </button>
        </div>

        {/* Text & Response Options */}
        <div className="flex flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#334654] pb-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-base font-bold text-[#f7d881]">{node.speaker}</h3>
              {supportCfg && (
                <span
                  className={`flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold ${
                    supportUsed
                      ? 'bg-[#22303a] text-[#94a8b5]'
                      : 'bg-[#173628] text-[#86efac]'
                  }`}
                >
                  {supportUsed ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" />
                      کمک یک‌بارمصرف دریافت شده
                    </>
                  ) : (
                    <>
                      <Gift className="h-3 w-3" />
                      کمک یک‌بارمصرف در دسترس
                    </>
                  )}
                </span>
              )}
            </div>
            <button
              onClick={onClose}
              className="hidden text-xs text-[#9eb2bd] hover:text-white sm:inline"
            >
              بستن (Esc)
            </button>
          </div>

          <p className="text-sm leading-7 text-[#eaf0f2]">{node.text}</p>

          <div className="flex flex-wrap gap-2 pt-1">
            {options.map((opt, idx) => {
              const targetSupportNpc =
                opt.action?.type === 'claim_support'
                  ? opt.action.npcId
                  : opt.action?.type === 'heal_full'
                    ? 'npc_doctor'
                    : null;
              const isClaimed = Boolean(targetSupportNpc && helperSupportUsed[targetSupportNpc]);

              return (
                <button
                  key={idx}
                  disabled={isClaimed}
                  onClick={() => onSelect(opt)}
                  className={`rpg-button border px-4 py-2 text-xs font-semibold ${
                    isClaimed
                      ? 'cursor-not-allowed border-[#374752] bg-[#162028] text-[#788c99]'
                      : 'border-[#54758a] bg-[#1c2c38] text-[#eef5f7] hover:border-[#f2c45a] hover:bg-[#263c4c]'
                  }`}
                >
                  {isClaimed ? `${opt.label} (استفاده‌شده)` : opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
