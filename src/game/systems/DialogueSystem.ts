import { DIALOGUES } from '../data/dialogues';
import { DialogueNode, DialogueOption, InventorySlot } from '../data/types';
import { InventorySystem } from './InventorySystem';

export class DialogueSystem {
  public static getNode(id: string): DialogueNode | null {
    return DIALOGUES[id] ?? null;
  }

  public static filterOptions(
    node: DialogueNode,
    flags: Record<string, boolean>,
    inventory: InventorySlot[],
  ): DialogueOption[] {
    return node.options.filter((opt) => {
      if (opt.requireFlag && !flags[opt.requireFlag]) return false;
      if (opt.hideIfFlag && flags[opt.hideIfFlag]) return false;
      if (opt.requireItem && !InventorySystem.hasItem(inventory, opt.requireItem)) return false;
      return true;
    });
  }
}
