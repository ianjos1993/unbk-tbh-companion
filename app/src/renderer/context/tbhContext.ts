import { createContext, useContext } from "react";
import type {
  Stats,
  ResolvedInventory,
  PriceStatus,
  PriceProgress,
  AppConfig,
} from "../../../shared/types";
import type { Language } from "../../core/i18n";

export interface TbhContextValue {
  stats: Stats | null;
  inventory: ResolvedInventory | null;
  priceStatus: PriceStatus | null;
  priceProgress: PriceProgress | null;
  lastPriceRefreshMessage: string | null;
  setPriceStatus: (status: PriceStatus | null) => void;
  clearPriceProgress: () => void;
  clearLastPriceRefreshMessage: () => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  theme: "classic" | "unbk";
  setTheme: (theme: "classic" | "unbk") => void;
  config: AppConfig | null;
}

export const TbhContext = createContext<TbhContextValue | null>(null);

export function useTbhContext(): TbhContextValue {
  const ctx = useContext(TbhContext);
  if (!ctx) {
    throw new Error("TbhProvider missing — wrap the renderer root in main.tsx");
  }
  return ctx;
}
