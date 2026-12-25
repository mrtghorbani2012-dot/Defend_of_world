import { ITEMS } from '../data/items';
import { InventorySlot } from '../data/types';

export class InventorySystem {
  public static getQuantity(inventory: InventorySlot[], itemId: string): number {
    return inventory.find((s) => s.itemId === itemId)?.quantity ?? 0;
  }

  public static hasItem(inventory: InventorySlot[], itemId: string): boolean {
    return this.getQuantity(inventory, itemId) > 0;
  }

  public static addItem(
    inventory: InventorySlot[],
    itemId: string,
    qty: number,
    bagCapacity: number,
  ): { ok: boolean; inventory: InventorySlot[]; reason?: string } {
    const def = ITEMS[itemId];
    if (!def) return { ok: false, inventory, reason: 'کالا یافت نشد.' };
    const clone = inventory.map((s) => ({ ...s }));
    const existing = clone.find((s) => s.itemId === itemId);
    if (existing) {
      if (existing.quantity >= def.maxStack) {
        return { ok: false, inventory, reason: 'ظرفیت این قلم تکمیل است.' };
      }
      existing.quantity = Math.min(def.maxStack, existing.quantity + qty);
      return { ok: true, inventory: clone };
    }
    if (clone.length >= bagCapacity) {
      return { ok: false, inventory, reason: 'ظرفیت کیف پر است! از فروشگاه ارتقا دهید.' };
    }
    clone.push({ itemId, quantity: Math.min(def.maxStack, qty) });
    return { ok: true, inventory: clone };
  }

  public static removeItem(
    inventory: InventorySlot[],
    itemId: string,
    qty = 1,
  ): InventorySlot[] {
    const clone = inventory.map((s) => ({ ...s }));
    const idx = clone.findIndex((s) => s.itemId === itemId);
    if (idx === -1) return clone;
    clone[idx].quantity -= qty;
    if (clone[idx].quantity <= 0) {
      clone.splice(idx, 1);
    }
    return clone;
  }
}
