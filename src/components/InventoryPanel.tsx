import React from 'react';
import {
  Apple,
  Backpack,
  Bell,
  BriefcaseMedical,
  Cpu,
  FileText,
  FlaskConical,
  Footprints,
  KeyRound,
  Map,
  Shield,
  Wrench,
  X,
} from 'lucide-react';
import { ITEMS } from '../game/data/items';
import { GameHUDState } from '../game/data/types';

export function renderItemIcon(iconKey: string, className = 'h-5 w-5') {
  switch (iconKey) {
    case 'medkit':
      return <BriefcaseMedical className={`${className} text-[#ef6f6c]`} />;
    case 'food':
      return <Apple className={`${className} text-[#79d18c]`} />;
    case 'shield':
      return <Shield className={`${className} text-[#5eead4]`} />;
    case 'decoy':
      return <Bell className={`${className} text-[#f5c75d]`} />;
    case 'bag':
      return <Backpack className={`${className} text-[#c49d74]`} />;
    case 'map':
      return <Map className={`${className} text-[#60a5fa]`} />;
    case 'boots':
      return <Footprints className={`${className} text-[#fbbf24]`} />;
    case 'key':
      return <KeyRound className={`${className} text-[#facc15]`} />;
    case 'gear':
      return <Wrench className={`${className} text-[#d6b68a]`} />;
    case 'fuse':
      return <Cpu className={`${className} text-[#38bdf8]`} />;
    case 'card':
      return <KeyRound className={`${className} text-[#2dd4bf]`} />;
    case 'serum':
      return <FlaskConical className={`${className} text-[#4ade80]`} />;
    default:
      return <FileText className={`${className} text-[#cbd5e1]`} />;
  }
}

interface Props {
  hud: GameHUDState;
  onUseItem: (itemId: string) => void;
  onClose: () => void;
}

export const InventoryPanel: React.FC<Props> = ({ hud, onUseItem, onClose }) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4" dir="rtl">
      <div className="rpg-panel flex max-h-[82vh] w-full max-w-xl flex-col p-5">
        <div className="flex items-center justify-between border-b border-[#334654] pb-3">
          <div>
            <h2 className="text-lg font-bold text-[#f7d881]">کیف تجهیزات و منابع</h2>
            <div className="mt-0.5 text-xs text-[#9eb2bd] tabular-nums">
              ظرفیت استفاده‌شده: {hud.inventory.length} از {hud.bagCapacity}
              {hud.mapUpgraded && ' · نقشه تقویت‌شده'}
              {hud.speedUpgraded && ' · کفش سبک‌تر'}
            </div>
          </div>
          <button
            onClick={onClose}
            className="rpg-button border border-[#465e6e] p-1.5 text-[#c7d6de] hover:border-[#f2c45a] hover:text-white"
            aria-label="بستن کیف"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rpg-scroll mt-4 flex flex-col gap-2.5 overflow-y-auto pr-1">
          {hud.inventory.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#9eb2bd]">
              کیف شما در حال حاضر خالی است. صندوق‌ها و فروشگاه محله را بررسی کنید.
            </div>
          ) : (
            hud.inventory.map((slot) => {
              const def = ITEMS[slot.itemId];
              if (!def) return null;
              return (
                <div
                  key={slot.itemId}
                  className="flex items-center justify-between gap-3 border border-[#344957] bg-[#16222c] p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#465e6e] bg-[#0f171f]">
                      {renderItemIcon(def.iconKey)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-[#eef4f6]">
                        <span>{def.name}</span>
                        <span className="text-xs font-normal text-[#f5c75d] tabular-nums">
                          ×{slot.quantity}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#a9bdc7]">{def.description}</p>
                    </div>
                  </div>
                  {def.usable && (
                    <button
                      onClick={() => onUseItem(slot.itemId)}
                      className="rpg-button shrink-0 border border-[#4fb38c] bg-[#1a3d33] px-3.5 py-1.5 text-xs font-bold text-[#c7f5e1] hover:bg-[#245245] whitespace-nowrap"
                    >
                      استفاده
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
