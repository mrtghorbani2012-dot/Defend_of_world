import { ITEMS } from '../data/items';
import { InventorySlot } from '../data/types';
import { InventorySystem } from './InventorySystem';

export interface PurchaseResult {
  ok: boolean;
  reason?: string;
  coins: number;
  inventory: InventorySlot[];
  bagCapacity: number;
  mapUpgraded: boolean;
  speedUpgraded: boolean;
}

export class EconomySystem {
  public static purchase(
    itemId: string,
    coins: number,
    inventory: InventorySlot[],
    bagCapacity: number,
    mapUpgraded: boolean,
    speedUpgraded: boolean,
  ): PurchaseResult {
    const item = ITEMS[itemId];
    if (!item || !item.shopAvailable) {
      return {
        ok: false,
        reason: 'این کالا برای خرید موجود نیست.',
        coins,
        inventory,
        bagCapacity,
        mapUpgraded,
        speedUpgraded,
      };
    }

    if (itemId === 'map_upgrade' && mapUpgraded) {
      return { ok: false, reason: 'نقشه قبلاً تقویت شده است.', coins, inventory, bagCapacity, mapUpgraded, speedUpgraded };
    }
    if (itemId === 'speed_boots' && speedUpgraded) {
      return { ok: false, reason: 'کفش سبک‌تر قبلاً خریداری شده است.', coins, inventory, bagCapacity, mapUpgraded, speedUpgraded };
    }
    if (itemId === 'bag_upgrade' && bagCapacity >= 24) {
      return { ok: false, reason: 'ظرفیت کیف در حداکثر میزان است.', coins, inventory, bagCapacity, mapUpgraded, speedUpgraded };
    }

    if (coins < item.price) {
      return {
        ok: false,
        reason: 'سکه کافی ندارید!',
        coins,
        inventory,
        bagCapacity,
        mapUpgraded,
        speedUpgraded,
      };
    }

    if (itemId === 'bag_upgrade') {
      return {
        ok: true,
        coins: coins - item.price,
        inventory,
        bagCapacity: bagCapacity + 6,
        mapUpgraded,
        speedUpgraded,
      };
    }
    if (itemId === 'map_upgrade') {
      return {
        ok: true,
        coins: coins - item.price,
        inventory,
        bagCapacity,
        mapUpgraded: true,
        speedUpgraded,
      };
    }
    if (itemId === 'speed_boots') {
      return {
        ok: true,
        coins: coins - item.price,
        inventory,
        bagCapacity,
        mapUpgraded,
        speedUpgraded: true,
      };
    }

    const add = InventorySystem.addItem(inventory, itemId, 1, bagCapacity);
    if (!add.ok) {
      return {
        ok: false,
        reason: add.reason,
        coins,
        inventory,
        bagCapacity,
        mapUpgraded,
        speedUpgraded,
      };
    }

    return {
      ok: true,
      coins: coins - item.price,
      inventory: add.inventory,
      bagCapacity,
      mapUpgraded,
      speedUpgraded,
    };
  }
}
