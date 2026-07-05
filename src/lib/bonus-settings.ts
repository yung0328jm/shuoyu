import { getDocument, setDocument } from "./data-sync";
import { isSupabaseEnabled } from "./supabase/client";

export interface BonusRulesSettings {
  description: string;
}

const LOCAL_KEY = "shuoyu_bonus_rules";

export const DEFAULT_BONUS_RULES: BonusRulesSettings = {
  description: `獎金制度說明

1. 出工滿 28 天：獎金 $5,000
2. 平日出工滿 24 天以上：加班時數 × $100 為獎金
3. 出工滿 28 天：加班時數 × $150 為獎金（取代第 2 項）`,
};

export function getBonusRules(): BonusRulesSettings {
  if (isSupabaseEnabled()) {
    return getDocument("bonus_rules", DEFAULT_BONUS_RULES);
  }
  if (typeof window === "undefined") return DEFAULT_BONUS_RULES;
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return DEFAULT_BONUS_RULES;
    return JSON.parse(raw) as BonusRulesSettings;
  } catch {
    return DEFAULT_BONUS_RULES;
  }
}

export function saveBonusRules(settings: BonusRulesSettings) {
  if (isSupabaseEnabled()) {
    setDocument("bonus_rules", settings);
    return;
  }
  localStorage.setItem(LOCAL_KEY, JSON.stringify(settings));
}
