import { AppToolbar } from "./AppToolbar";
import { cn } from "../lib/cn";
import { useTbhContext } from "../context/tbhContext";
import { t } from "../../core/i18n";
import logoImg from "../logo.png";

export type TabId =
  | "live"
  | "inventory"
  | "chests"
  | "pets"
  | "market"
  | "offers"
  | "settings"
  | "about";

const TABS: { id: TabId }[] = [
  { id: "live" },
  { id: "inventory" },
  { id: "offers" },
  { id: "chests" },
  { id: "pets" },
  { id: "market" },
  { id: "settings" },
  { id: "about" },
];

export function AppTabBar({ tab, onTabChange }: { tab: TabId; onTabChange: (tab: TabId) => void }) {
  const { language } = useTbhContext();

  const getTabLabel = (id: TabId): string => {
    if (id === "live") return t(language, "tabLive");
    if (id === "inventory") return t(language, "tabInventory");
    if (id === "chests") return t(language, "tabChests");
    if (id === "pets") return t(language, "tabPets");
    if (id === "market") return t(language, "tabMarket");
    if (id === "offers") return t(language, "tabOffers");
    if (id === "settings") return t(language, "tabSettings");
    if (id === "about") return t(language, "tabAbout");
    return id;
  };

  return (
    <div className="flex items-end gap-2 border-b border-border bg-panel px-2 pt-1.5">
      <div className="logo-container">
        <img src={logoImg} alt="UnBK Logo" className="logo-img" />
      </div>
      <nav className="flex min-w-0 flex-1 gap-0.5" aria-label="Main tabs">
        {TABS.map((tItem) => (
          <button
            key={tItem.id}
            type="button"
            className={cn(
              "cursor-pointer rounded-t-md border-none px-3.5 py-2 text-[13px]",
              tItem.id === tab ? "bg-card text-fg" : "bg-transparent text-muted hover:text-fg",
            )}
            onClick={() => onTabChange(tItem.id)}
          >
            {getTabLabel(tItem.id)}
          </button>
        ))}
      </nav>
      <AppToolbar />
    </div>
  );
}
