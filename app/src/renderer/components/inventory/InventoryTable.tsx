import { memo } from "react";
import { gradeLabel, typeLabel } from "../../../core/labels";
import { formatMoney } from "../../../core/steamPrice";
import { unassignedCount } from "../../../core/inventory/location";
import { gradeColor } from "./gradeColor";
import { MarketListingLink } from "./MarketListingLink";
import type { ResolvedInventoryRow } from "../../../../shared/types";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { cn } from "../../lib/cn";
import { useTbhContext } from "../../context/tbhContext";
import { t } from "../../../core/i18n";

function priceSourceTitle(
  source: ResolvedInventoryRow["priceSource"],
  lang: string,
): string | undefined {
  if (source === "median") {
    return lang === "pt-BR"
      ? "Média de vendas recentes no Mercado Steam"
      : "Recent sale median on Steam Market";
  }
  if (source === "lowest") {
    return lang === "pt-BR"
      ? "Menor preço listado (sem vendas recentes na Steam)"
      : "Lowest listing (no recent sales on Steam)";
  }
  return undefined;
}

function emptyPriceDisplay(
  row: ResolvedInventoryRow,
  lang: string,
): { label: string; title: string } {
  if (row.priceChecked) {
    return {
      label: lang === "pt-BR" ? "Sem listagens" : "No active listings",
      title:
        lang === "pt-BR"
          ? "Nenhuma listagem ativa no Mercado Steam ou vendas recentes para este item"
          : "No active Steam Market listings or recent sales for this item",
    };
  }
  return {
    label: "—",
    title: lang === "pt-BR" ? "Preço da Steam ainda não carregado" : "Steam price not loaded yet",
  };
}

export interface InventoryTableProps {
  rows: ResolvedInventoryRow[];
  currency: string;
  sortKey: "name" | "grade" | "level" | "type" | "count" | "inUse" | "price" | "value";
  sortDir: "asc" | "desc";
  onSort: (
    key: "name" | "grade" | "level" | "type" | "count" | "inUse" | "price" | "value",
  ) => void;
  onClearFilters: () => void;
}

function SortArrow({ active, dir }: { active: boolean; dir: "asc" | "desc" }) {
  if (!active) return null;
  return <>{dir === "asc" ? " \u25b2" : " \u25bc"}</>;
}

const thClass =
  "sticky top-0 z-[1] bg-panel px-2.5 py-1.5 text-left text-muted cursor-pointer select-none border-b border-border font-semibold";
const thNumClass = cn(thClass, "text-right");
const tdClass = "px-2.5 py-1.5 border-b border-border";
const tdNumClass = cn(tdClass, "text-right");

const InventoryRow = memo(function InventoryRow({
  row,
  currency,
}: {
  row: ResolvedInventoryRow;
  currency: string;
}) {
  const { language } = useTbhContext();
  const inUse = row.inUseCount ?? 0;
  const emptyPrice = row.marketHashName ? emptyPriceDisplay(row, language) : null;
  const locLabels =
    language === "pt-BR"
      ? { inv: "Inv", stash: "Stash", trading: "Troca", equipped: "Equip" }
      : { inv: "Inv", stash: "St", trading: "Tr", equipped: "Eq" };

  return (
    <tr
      className={cn(
        "hover:bg-card [content-visibility:auto] [contain-intrinsic-size:0_36px]",
        !row.known && "opacity-70",
      )}
    >
      <td className={tdClass}>
        <span
          className="mr-1 inline-block size-[9px] shrink-0 rounded-full"
          style={{ background: gradeColor(row.grade) }}
        />
        {row.marketHashName ? (
          <MarketListingLink hash={row.marketHashName} title={t(language, "openSteamMarket")}>
            {row.name}
          </MarketListingLink>
        ) : (
          row.name
        )}
        {row.chaoticCount > 0 && (
          <span className="text-gold" title="Chaotic">
            {" "}
            &#9670;
          </span>
        )}
      </td>
      <td className={tdClass} style={{ color: gradeColor(row.grade) }}>
        {gradeLabel(row.grade, language)}
      </td>
      <td className={tdNumClass}>
        {row.level != null ? row.level : <span className="text-muted">-</span>}
      </td>
      <td className={cn(tdClass, "text-muted")}>{typeLabel(row.type, language)}</td>
      <td className={tdNumClass}>{row.count}</td>
      <td className={tdNumClass}>
        {(row.inventoryCount ?? 0) > 0 && (
          <span
            className="mr-1.5 inline-block text-[11px] text-muted"
            title={t(language, "locInventory")}
          >
            {locLabels.inv} {row.inventoryCount}
          </span>
        )}
        {(row.stashCount ?? 0) > 0 && (
          <span
            className="mr-1.5 inline-block text-[11px] text-muted"
            title={t(language, "locStash")}
          >
            {locLabels.stash} {row.stashCount}
          </span>
        )}
        {(row.tradingCount ?? 0) > 0 && (
          <span
            className="mr-1.5 inline-block text-[11px] text-muted"
            title={t(language, "locTrading")}
          >
            {locLabels.trading} {row.tradingCount}
          </span>
        )}
        {inUse > 0 && (
          <span
            className="mr-1.5 inline-block text-[11px] text-muted"
            title={t(language, "locEquipped")}
          >
            {locLabels.equipped} {inUse}
          </span>
        )}
        {unassignedCount(row) > 0 && (
          <span
            className="mr-1.5 inline-block text-[11px] text-muted"
            title={t(language, "locUnassigned")}
          >
            ?
          </span>
        )}
      </td>
      <td className={tdNumClass}>
        {inUse > 0 ? (
          <span className="text-accent">
            {inUse}
            {inUse < row.count ? `/${row.count}` : ""}
          </span>
        ) : (
          <span className="text-muted">-</span>
        )}
      </td>
      <td className={tdNumClass}>
        {row.marketHashName ? (
          row.priceRaw ? (
            <MarketListingLink
              hash={row.marketHashName}
              title={priceSourceTitle(row.priceSource, language)}
            >
              {row.priceRaw}
            </MarketListingLink>
          ) : (
            <MarketListingLink hash={row.marketHashName} title={emptyPrice!.title}>
              <span className="text-muted">{emptyPrice!.label}</span>
            </MarketListingLink>
          )
        ) : (
          <span className="text-muted" title={t(language, "priceNotPriced")}>
            -
          </span>
        )}
      </td>
      <td className={tdNumClass}>
        {row.marketHashName ? (
          <MarketListingLink
            hash={row.marketHashName}
            title={
              row.value != null && Number.isFinite(row.value)
                ? `${priceSourceTitle(row.priceSource, language) ?? "Steam Market"} · ${t(language, "stackValue")}`
                : t(language, "openSteamMarket")
            }
          >
            {row.value != null && Number.isFinite(row.value)
              ? formatMoney(row.value, currency)
              : "-"}
          </MarketListingLink>
        ) : (
          "-"
        )}
      </td>
    </tr>
  );
});

export function InventoryTable({
  rows,
  currency,
  sortKey,
  sortDir,
  onSort,
  onClearFilters,
}: InventoryTableProps) {
  const { language } = useTbhContext();
  return (
    <Card padding="none" className="min-h-[200px] flex-1 overflow-auto">
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr>
            <th className={thClass} onClick={() => onSort("name")}>
              {t(language, "colName")}
              <SortArrow active={sortKey === "name"} dir={sortDir} />
            </th>
            <th className={thClass} onClick={() => onSort("grade")}>
              {t(language, "colGrade")}
              <SortArrow active={sortKey === "grade"} dir={sortDir} />
            </th>
            <th className={thNumClass} onClick={() => onSort("level")}>
              {t(language, "colLevel")}
              <SortArrow active={sortKey === "level"} dir={sortDir} />
            </th>
            <th className={thClass} onClick={() => onSort("type")}>
              {t(language, "colType")}
              <SortArrow active={sortKey === "type"} dir={sortDir} />
            </th>
            <th className={thNumClass} onClick={() => onSort("count")}>
              {t(language, "colCount")}
              <SortArrow active={sortKey === "count"} dir={sortDir} />
            </th>
            <th className={thNumClass}>{t(language, "colLocation")}</th>
            <th className={thNumClass} onClick={() => onSort("inUse")}>
              {t(language, "colInUse")}
              <SortArrow active={sortKey === "inUse"} dir={sortDir} />
            </th>
            <th className={thNumClass} onClick={() => onSort("price")}>
              {t(language, "colPrice")}
              <SortArrow active={sortKey === "price"} dir={sortDir} />
            </th>
            <th className={thNumClass} onClick={() => onSort("value")}>
              {t(language, "colValue")}
              <SortArrow active={sortKey === "value"} dir={sortDir} />
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={9} className="px-3 py-6 text-center text-muted">
                {t(language, "noItemsMatchFilters")}{" "}
                <Button size="sm" className="ml-1.5" onClick={onClearFilters}>
                  {t(language, "btnClearFilters")}
                </Button>
              </td>
            </tr>
          ) : (
            rows.map((row) => <InventoryRow key={row.itemKey} row={row} currency={currency} />)
          )}
        </tbody>
      </table>
    </Card>
  );
}
