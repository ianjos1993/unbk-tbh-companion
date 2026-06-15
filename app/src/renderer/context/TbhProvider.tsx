import { useEffect, useMemo, useState, startTransition, type ReactNode } from "react";
import type {
  Stats,
  ResolvedInventory,
  PriceStatus,
  PriceProgress,
  AppConfig,
} from "../../../shared/types";
import { formatPriceRefreshMessage } from "../lib/formatPriceRefreshMessage";
import { reportIpcError } from "../lib/reportError";
import { TbhContext } from "./tbhContext";
import type { Language } from "../../core/i18n";

export function TbhProvider({ children }: { children: ReactNode }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [inventory, setInventory] = useState<ResolvedInventory | null>(null);
  const [priceStatus, setPriceStatus] = useState<PriceStatus | null>(null);
  const [priceProgress, setPriceProgress] = useState<PriceProgress | null>(null);
  const [lastPriceRefreshMessage, setLastPriceRefreshMessage] = useState<string | null>(null);
  const [language, setLanguage] = useState<Language>("en");
  const [theme, setTheme] = useState<"classic" | "unbk">("classic");
  const [config, setConfig] = useState<AppConfig | null>(null);

  useEffect(() => {
    let mounted = true;

    void Promise.all([
      window.tbh.getStats(),
      window.tbh.getInventory(),
      window.tbh.pricesStatus(),
      window.tbh.getConfig(),
    ])
      .then(([s, inv, ps, cfg]) => {
        if (!mounted) return;
        if (s) setStats(s);
        if (inv) setInventory(inv);
        setPriceStatus(ps);
        if (cfg) {
          setConfig(cfg);
          setLanguage(cfg.language ?? "en");
          setTheme(cfg.theme ?? "classic");
        }
      })
      .catch(reportIpcError);

    const offConfig = window.tbh.onConfigUpdated((cfg) => {
      if (mounted) {
        setConfig(cfg);
        setLanguage(cfg.language ?? "en");
        setTheme(cfg.theme ?? "classic");
      }
    });

    const offStats = window.tbh.onStats((s) => setStats(s));
    const offInventory = window.tbh.onInventory((inv) => setInventory(inv));
    const offPriceStatus = window.tbh.onPriceStatus((ps) => {
      if (mounted) {
        setPriceStatus(ps);
        if (ps.freshCount === 0) {
          setLastPriceRefreshMessage(null);
        }
      }
    });
    const offProgress = window.tbh.onPricesProgress((p) => {
      if (p.finished) {
        startTransition(() => setPriceProgress(null));
        void window.tbh
          .pricesStatus()
          .then((ps) => {
            if (!mounted) return;
            setPriceStatus(ps);
            if (p.result) {
              setLastPriceRefreshMessage(
                formatPriceRefreshMessage({ ok: true, ...p.result, ownedTargets: ps.ownedTargets }),
              );
            }
          })
          .catch(reportIpcError);
        return;
      }
      startTransition(() => setPriceProgress(p));
      void window.tbh
        .pricesStatus()
        .then((ps) => {
          if (mounted) setPriceStatus(ps);
        })
        .catch(reportIpcError);
    });

    return () => {
      mounted = false;
      offConfig();
      offStats();
      offInventory();
      offPriceStatus();
      offProgress();
    };
  }, []);

  useEffect(() => {
    document.body.classList.remove("theme-classic", "theme-unbk");
    document.body.classList.add(`theme-${theme}`);
  }, [theme]);

  const value = useMemo(
    () => ({
      stats,
      inventory,
      priceStatus,
      priceProgress,
      lastPriceRefreshMessage,
      setPriceStatus,
      clearPriceProgress: () => setPriceProgress(null),
      clearLastPriceRefreshMessage: () => setLastPriceRefreshMessage(null),
      language,
      setLanguage: (lang: Language) => {
        setLanguage(lang);
        void window.tbh.saveConfig({ language: lang }).catch(reportIpcError);
      },
      theme,
      setTheme: (t: "classic" | "unbk") => {
        setTheme(t);
        void window.tbh.saveConfig({ theme: t }).catch(reportIpcError);
      },
      config,
    }),
    [
      stats,
      inventory,
      priceStatus,
      priceProgress,
      lastPriceRefreshMessage,
      language,
      theme,
      config,
    ],
  );

  return <TbhContext.Provider value={value}>{children}</TbhContext.Provider>;
}
