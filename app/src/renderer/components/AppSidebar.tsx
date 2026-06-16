import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { useTbhContext } from "../context/tbhContext";
import { t } from "../../core/i18n";
import type { TabId } from "./AppTabBar";
import { version } from "../../../package.json";

const NAV: { id: TabId; icon: ReactNode }[] = [
  { id: "live", icon: <LiveIcon /> },
  { id: "inventory", icon: <InventoryIcon /> },
  { id: "offers", icon: <OffersIcon /> },
  { id: "chests", icon: <ChestsIcon /> },
  { id: "pets", icon: <PetsIcon /> },
  { id: "market", icon: <MarketIcon /> },
  { id: "settings", icon: <SettingsIcon /> },
  { id: "about", icon: <AboutIcon /> },
];

import type { Language } from "../../core/i18n";

function tabLabel(id: TabId, language: Language): string {
  if (id === "live") return t(language, "tabLive");
  if (id === "inventory") return t(language, "tabInventory");
  if (id === "chests") return t(language, "tabChests");
  if (id === "pets") return t(language, "tabPets");
  if (id === "market") return t(language, "tabMarket");
  if (id === "offers") return t(language, "tabOffers");
  if (id === "settings") return t(language, "tabSettings");
  if (id === "about") return t(language, "tabAbout");
  return id;
}

export function AppSidebar({
  tab,
  onTabChange,
}: {
  tab: TabId;
  onTabChange: (tab: TabId) => void;
}) {
  const { language } = useTbhContext();
  const pt = language === "pt-BR";

  return (
    <aside className="app-sidebar flex w-[188px] shrink-0 flex-col border-r border-border/50">
      <div className="app-sidebar-brand px-4 py-5">
        <div className="app-sidebar-logo" aria-hidden>
          TBH
        </div>
        <div className="mt-1 text-[11px] font-medium tracking-wide text-muted">
          {pt ? "Companion" : "Companion"}
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 px-2.5" aria-label="Main navigation">
        {NAV.map((item) => {
          const active = item.id === tab;
          return (
            <button
              key={item.id}
              type="button"
              className={cn("app-nav-item", active && "app-nav-item-active")}
              onClick={() => onTabChange(item.id)}
            >
              <span className="app-nav-icon">{item.icon}</span>
              <span className="truncate">{tabLabel(item.id, language)}</span>
            </button>
          );
        })}
      </nav>

      <div className="app-sidebar-tools px-2.5 pb-2" role="toolbar" aria-label="Overlays">
        <p className="app-sidebar-tools-label">{pt ? "Overlays" : "Overlays"}</p>
        <button
          type="button"
          className="app-tool-btn"
          title={pt ? "Abrir mini overlay de stats" : "Open mini stats overlay"}
          onClick={() => window.tbh.openOverlay()}
        >
          <MiniIcon />
          Mini
        </button>
        <button
          type="button"
          className="app-tool-btn"
          title={pt ? "Abrir rastreador de drops de baús" : "Open Stage boss chest tracker"}
          onClick={() => window.tbh.openBoxTracker()}
        >
          <BoxIcon />
          {pt ? "Drop de Baús" : "Boss chests"}
        </button>
      </div>

      <div className="app-sidebar-footer">
        <span className="text-[10px] text-muted/80">v{version}</span>
        <div className="mt-1.5 flex flex-wrap gap-x-2 gap-y-0.5 text-[10px]">
          <a href="https://www.unbk.com.br" target="_blank" rel="noopener noreferrer">
            unbk.com.br
          </a>
          <a href="https://discord.gg/unbk" target="_blank" rel="noopener noreferrer">
            Discord
          </a>
        </div>
      </div>
    </aside>
  );
}

function LiveIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden>
      <path
        d="M3 14 7 10l3 3 7-7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function InventoryIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden>
      <rect x="3" y="3" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="11" y="3" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="3" y="11" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="11" y="11" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function ChestsIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden>
      <path d="M4 8h12v8H4V8Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M4 8 10 5l6 3" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M10 5v13" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function PetsIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden>
      <circle cx="7" cy="8" r="2" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="13" cy="8" r="2" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="5" cy="13" r="1.5" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="15" cy="13" r="1.5" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="10" cy="14" r="1.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function MarketIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden>
      <path
        d="M4 6h12l-1.2 8H5.2L4 6Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M8 6V4h4v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function OffersIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden>
      <path
        d="M10 3 12 8h5l-4 3 1.5 5L10 13l-4.5 3L7 11 3 8h5L10 3Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden>
      <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M10 3v1.5M10 15.5V17M3 10h1.5M15.5 10H17M5.05 5.05l1.06 1.06M13.89 13.89l1.06 1.06M5.05 14.95l1.06-1.06M13.89 6.11l1.06-1.06"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function AboutIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden>
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.4" />
      <path d="M10 9v5M10 6.5v.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function MiniIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden className="size-3.5">
      <rect x="2" y="3" width="12" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M5 11V8h2v3M9 11V6h2v5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BoxIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden className="size-3.5">
      <path
        d="M3 5.5 8 3l5 2.5v5L8 13 3 10.5v-5Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
