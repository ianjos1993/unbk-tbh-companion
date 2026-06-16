import { useState } from "react";
import { formatMoney } from "../../../core/steamPrice";
import { GradeBars } from "./GradeBars";
import type { ResolvedInventory } from "../../../../shared/types";
import { reportIpcError } from "../../lib/reportError";
import { Button } from "../ui/Button";
import { HintBanner } from "../ui/HintBanner";
import { LinkButton } from "../ui/LinkButton";
import { StatCard } from "../ui/StatCard";
import { useTbhContext } from "../../context/tbhContext";
import { t } from "../../../core/i18n";

export function InventorySummary({
  inv,
  chestTotal,
  currency,
  onViewChests,
}: {
  inv: ResolvedInventory;
  chestTotal: number;
  currency: string;
  onViewChests?: () => void;
}) {
  const { language } = useTbhContext();
  const c = inv.composition;
  const [catalogBusy, setCatalogBusy] = useState(false);
  const [catalogMessage, setCatalogMessage] = useState<string | null>(null);

  async function onRefreshCatalog() {
    setCatalogBusy(true);
    setCatalogMessage(null);
    try {
      const before = c.unknownCount ?? 0;
      const result = await window.tbh.refreshGameData();
      if (result.ok) {
        const after = result.status.count;
        setCatalogMessage(
          t(language, "catalogUpdatedMsg", {
            count: after.toLocaleString(language === "pt-BR" ? "pt-BR" : "en-US"),
          }) +
            (before > 0
              ? language === "pt-BR"
                ? " Itens desconhecidos restantes podem não estar listados no tbh.city ainda."
                : " Remaining unknown items may not be listed on tbh.city yet."
              : ""),
        );
      } else {
        setCatalogMessage(
          t(language, "catalogRefreshFailedMsg", {
            error:
              result.error ??
              (language === "pt-BR"
                ? "não foi possível buscar o catálogo"
                : "could not fetch catalog"),
          }),
        );
      }
    } catch (err) {
      reportIpcError(err);
      setCatalogMessage(t(language, "catalogRefreshFailedNetworkMsg"));
    } finally {
      setCatalogBusy(false);
    }
  }

  return (
    <>
      <div className="grid grid-cols-4 gap-2.5">
        <StatCard
          valueFirst
          label={t(language, "itemsOwned")}
          value={(c.total ?? 0).toLocaleString(language === "pt-BR" ? "pt-BR" : "en-US")}
        />
        <StatCard
          valueFirst
          label={t(language, "distinctItems")}
          value={inv.rows.length.toLocaleString(language === "pt-BR" ? "pt-BR" : "en-US")}
        />
        <StatCard
          valueFirst
          label={t(language, "steamValuePriced")}
          value={
            c.valuedTotal != null && Number.isFinite(c.valuedTotal)
              ? formatMoney(c.valuedTotal, currency)
              : "-"
          }
        />
        <StatCard
          valueFirst
          label={
            <>
              {t(language, "unopenedChests")}
              {onViewChests ? (
                <>
                  {" "}
                  <LinkButton onClick={onViewChests}>{t(language, "viewChestsLink")}</LinkButton>
                </>
              ) : null}
            </>
          }
          value={chestTotal.toLocaleString(language === "pt-BR" ? "pt-BR" : "en-US")}
        />
      </div>
      <GradeBars composition={c} />
      {(c.unknownCount ?? 0) > 0 && (
        <HintBanner>
          {t(language, "catalogItemsUnknown", { count: c.unknownCount })}{" "}
          <Button
            size="sm"
            className="ml-1.5"
            disabled={catalogBusy}
            onClick={() => void onRefreshCatalog()}
          >
            {catalogBusy ? t(language, "btnRefreshing") : t(language, "btnRefreshCatalog")}
          </Button>
        </HintBanner>
      )}
      {catalogMessage ? <HintBanner>{catalogMessage}</HintBanner> : null}
    </>
  );
}
