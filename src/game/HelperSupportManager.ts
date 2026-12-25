export interface HelperSupportConfig {
  npcId: string;
  name: string;
  supportLabel: string;
  description: string;
  healAmount?: number;
  fullHeal?: boolean;
  grantCoins?: number;
  grantItemId?: string;
  grantItemQty?: number;
}

/**
 * Single centralized source of truth defining each companion NPC's
 * strictly ONE-TIME support gift per playthrough.
 */
export const HELPER_SUPPORT_CATALOG: Record<string, HelperSupportConfig> = {
  npc_doctor: {
    npcId: 'npc_doctor',
    name: 'دکتر راد',
    supportLabel: 'مراقبت درمانی ویژه (یک‌بارمصرف)',
    description: 'بازیابی کامل سلامتی شما در این دور بازی — فقط یک بار قابل استفاده.',
    fullHeal: true,
  },
  npc_sara: {
    npcId: 'npc_sara',
    name: 'سارا',
    supportLabel: 'کمک غذایی همراه (یک‌بارمصرف)',
    description: 'یک جیره غذایی سالم برای شروع ماجرا — فقط یک بار.',
    grantItemId: 'food_ration',
    grantItemQty: 1,
    healAmount: 1,
  },
  npc_elder: {
    npcId: 'npc_elder',
    name: 'آقا بزرگمهر',
    supportLabel: 'هدیه راهنما (یک‌بارمصرف)',
    description: '۱۵ سکه کمکی برای تهیه تجهیزات ضروری — فقط یک بار.',
    grantCoins: 15,
  },
  npc_merchant: {
    npcId: 'npc_merchant',
    name: 'آقا کریم',
    supportLabel: 'تخفیف خوش‌آمدگویی (یک‌بارمصرف)',
    description: 'یک زنگوله حواس‌پرتی هدیه برای عبور امن از مبتلایان.',
    grantItemId: 'decoy_chime',
    grantItemQty: 1,
  },
  npc_mechanic: {
    npcId: 'npc_mechanic',
    name: 'فرهاد',
    supportLabel: 'کیت محافظ اضطراری (یک‌بارمصرف)',
    description: 'یک محافظ موقت برای عبور از کارخانه پرخطر.',
    grantItemId: 'shield_charm',
    grantItemQty: 1,
  },
  npc_staff: {
    npcId: 'npc_staff',
    name: 'خانم نادری',
    supportLabel: 'بسته درمانی آزمایشگاه (یک‌بارمصرف)',
    description: 'یک بسته درمانی آماده برای ادامه کاوش در بخش مرکزی.',
    grantItemId: 'medkit',
    grantItemQty: 1,
  },
};

/**
 * Centralized one-time NPC helper support manager.
 * Guarantees:
 * 1. State is recorded as USED **before** executing the grant callback.
 * 2. Prevents duplicate execution from rapid double-clicks or concurrent triggers.
 * 3. Persists cleanly in SaveData across dialogue reopen, retry, and page reload.
 * 4. Each NPC is tracked strictly independently.
 */
export class HelperSupportManager {
  private used: Record<string, boolean> = {};
  private inFlight = new Set<string>();

  constructor(initialState?: Record<string, boolean>) {
    this.reset(initialState);
  }

  public reset(initialState?: Record<string, boolean>) {
    this.used = {};
    this.inFlight.clear();
    Object.keys(HELPER_SUPPORT_CATALOG).forEach((id) => {
      this.used[id] = Boolean(initialState?.[id]);
    });
  }

  public hasUsed(npcId: string): boolean {
    return Boolean(this.used[npcId]);
  }

  public getConfig(npcId: string): HelperSupportConfig | null {
    return HELPER_SUPPORT_CATALOG[npcId] ?? null;
  }

  public getAllUsedMap(): Record<string, boolean> {
    return { ...this.used };
  }

  public getAllStatuses(): Array<{ npcId: string; name: string; label: string; used: boolean }> {
    return Object.values(HELPER_SUPPORT_CATALOG).map((cfg) => ({
      npcId: cfg.npcId,
      name: cfg.name,
      label: cfg.supportLabel,
      used: Boolean(this.used[cfg.npcId]),
    }));
  }

  /**
   * Claims one-time NPC support atomically.
   * Marks used=true BEFORE invoking `onGrant` so retries/double-clicks can never duplicate.
   */
  public claimSupport(
    npcId: string,
    onGrant: (cfg: HelperSupportConfig) => void,
    onPersist: () => void,
  ): { granted: boolean; reason?: string } {
    const cfg = HELPER_SUPPORT_CATALOG[npcId];
    if (!cfg) {
      return { granted: false, reason: 'این شخصیت کمک ویژه ثبت‌شده‌ای ندارد.' };
    }
    if (this.used[npcId]) {
      return { granted: false, reason: `شما قبلاً کمک یک‌بارمصرف ${cfg.name} را دریافت کرده‌اید.` };
    }
    if (this.inFlight.has(npcId)) {
      return { granted: false, reason: 'درخواست در حال بررسی است.' };
    }

    // Lock + mark used BEFORE applying any effect or reward!
    this.inFlight.add(npcId);
    this.used[npcId] = true;
    try {
      onPersist();
      onGrant(cfg);
      return { granted: true };
    } finally {
      this.inFlight.delete(npcId);
    }
  }
}
