import React from 'react';
import { Coins, X } from 'lucide-react';
import { ITEMS, SHOP_ITEM_IDS } from '../game/data/items';
import { GameHUDState } from '../game/data/types';
import { renderItemIcon } from './InventoryPanel';

interface Props {
  hud: GameHUDState;
  onBuy: (itemId: string) => void;
  onClose: () => void;
}

export const ShopPanel: React.FC<Props> = ({ hud, onBuy, onClose }) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4" dir="rtl">
      <div className="rpg-panel flex max-h-[84vh] w-full max-w-2xl flex-col p-5">
        <div className="flex items-center justify-between border-b border-[#334654] pb-3">
          <div>
            <h2 className="text-lg font-bold text-[#f7d881]">فروشگاه تجهیزات</h2>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#f5c75d] tabular-nums">
              <Coins className="h-3.5 w-3.5" />
              <span>موجودی فعلی: {hud.coins} سکه</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rpg-button border border-[#465e6e] p-1.5 text-[#c7d6de] hover:border-[#f2c45a] hover:text-white"
            aria-label="بستن فروشگاه"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rpg-scroll mt-4 grid grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
          {SHOP_ITEM_IDS.map((id) => {
            const def = ITEMS[id];
            if (!def) return null;
            const ownedUpgrade =
              (id === 'map_upgrade' && hud.mapUpgraded) ||
              (id === 'speed_boots' && hud.speedUpgraded) ||
              (id === 'bag_upgrade' && hud.bagCapacity >= 24);
            const canAfford = hud.coins >= def.price;

            return (
              <div
                key={id}
                className="flex flex-col justify-between gap-3 border border-[#344957] bg-[#16222c] p-3"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#465e6e] bg-[#0f171f]">
                    {renderItemIcon(def.iconKey)}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#eef4f6]">{def.name}</div>
                    <p className="mt-1 text-xs leading-5 text-[#a9bdc7]">{def.description}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-[#293a47] pt-2">
                  <span className="flex items-center gap-1 text-xs font-bold text-[#f5c75d] tabular-nums">
                    <Coins className="h-3.5 w-3.5" />
                    {def.price} سکه
                  </span>
                  <button
                    disabled={ownedUpgrade || !canAfford}
                    onClick={() => onBuy(id)}
                    className="rpg-button border border-[#f2c45a] bg-[#b55a26] px-3.5 py-1 text-xs font-bold text-white hover:bg-[#d16a2f] disabled:border-[#3e4e59] disabled:bg-[#232f38] disabled:text-[#7e919c] whitespace-nowrap"
                  >
                    {ownedUpgrade ? 'فعال است' : canAfford ? 'خرید' : 'سکه ناکافی'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
