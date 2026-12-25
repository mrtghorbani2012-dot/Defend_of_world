import { QUEST_MAP, QUESTS } from '../data/quests';
import { QuestDef, RegionId } from '../data/types';

export class QuestSystem {
  public static getQuest(id: string): QuestDef | null {
    return QUEST_MAP[id] ?? null;
  }

  public static getRegionQuests(regionId: RegionId): QuestDef[] {
    return QUESTS.filter((q) => q.regionId === regionId);
  }

  public static resolveActiveQuest(
    currentId: string,
    completedQuests: string[],
  ): QuestDef | null {
    const cur = QUEST_MAP[currentId];
    if (cur && !completedQuests.includes(cur.id)) {
      return cur;
    }
    const next = QUESTS.find((q) => !completedQuests.includes(q.id));
    return next ?? null;
  }
}
