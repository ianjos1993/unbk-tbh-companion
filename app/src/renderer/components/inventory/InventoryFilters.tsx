import { gradeLabel, typeLabel } from "../../../core/labels";
import type { LocationFilter, SortKey } from "../../lib/inventoryFilters";
import { Field } from "../ui/Field";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { usePriceStatus, usePriceActions } from "../../lib/usePrices";
import { reportIpcError } from "../../lib/reportError";
import { useTbhContext } from "../../context/tbhContext";
import { t } from "../../../core/i18n";

export interface InventoryFiltersProps {
  query: string;
  tradableOnly: boolean;
  inUseOnly: boolean;
  gradeFilter: string;
  typeFilter: string;
  locationFilter: LocationFilter;
  gradeOptions: string[];
  typeOptions: string[];
  shownCount: number;
  onQueryChange: (q: string) => void;
  onTradableOnlyChange: (v: boolean) => void;
  onInUseOnlyChange: (v: boolean) => void;
  onGradeFilterChange: (g: string) => void;
  onTypeFilterChange: (t: string) => void;
  onLocationFilterChange: (l: LocationFilter) => void;
}

export function InventoryFilters({
  query,
  tradableOnly,
  inUseOnly,
  gradeFilter,
  typeFilter,
  locationFilter,
  gradeOptions,
  typeOptions,
  shownCount,
  onQueryChange,
  onTradableOnlyChange,
  onInUseOnlyChange,
  onGradeFilterChange,
  onTypeFilterChange,
  onLocationFilterChange,
}: InventoryFiltersProps) {
  const { language } = useTbhContext();
  const status = usePriceStatus();
  const { setPriceStatus, clearPriceProgress, clearLastPriceRefreshMessage } = usePriceActions();
  const running = status?.running ?? false;

  async function handleRefresh() {
    clearLastPriceRefreshMessage();
    clearPriceProgress();
    try {
      const res = await window.tbh.refreshPrices(false);
      setPriceStatus(res.status);
    } catch (err) {
      reportIpcError(err, "inventory-refresh");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Input
        className="max-w-xs flex-1"
        placeholder={t(language, "searchItemsPlaceholder")}
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
      />
      <Select
        className="min-w-0"
        value={gradeFilter}
        onChange={(e) => onGradeFilterChange(e.target.value)}
        title={t(language, "titleFilterGrade")}
      >
        <option value="ALL">{t(language, "allGrades")}</option>
        {gradeOptions.map((g) => (
          <option key={g} value={g}>
            {gradeLabel(g, language)}
          </option>
        ))}
      </Select>
      <Select
        className="min-w-0"
        value={typeFilter}
        onChange={(e) => onTypeFilterChange(e.target.value)}
        title={t(language, "titleFilterType")}
      >
        <option value="ALL">{t(language, "allTypes")}</option>
        {typeOptions.map((tOpt) => (
          <option key={tOpt} value={tOpt}>
            {typeLabel(tOpt, language)}
          </option>
        ))}
      </Select>
      <Select
        className="min-w-0"
        value={locationFilter}
        onChange={(e) => onLocationFilterChange(e.target.value as LocationFilter)}
        title={t(language, "titleFilterLocation")}
      >
        <option value="ALL">{t(language, "allLocations")}</option>
        <option value="inventory">{t(language, "locInventory")}</option>
        <option value="stash">{t(language, "locStash")}</option>
        <option value="trading">{t(language, "locTrading")}</option>
        <option value="equipped">{t(language, "locEquipped")}</option>
        <option value="unknown">{t(language, "locUnknown")}</option>
      </Select>
      <Field label={t(language, "tradableOnly")} checkbox>
        <input
          type="checkbox"
          checked={tradableOnly}
          onChange={(e) => onTradableOnlyChange(e.target.checked)}
        />
      </Field>
      <Field label={t(language, "inUseOnly")} checkbox>
        <input
          type="checkbox"
          checked={inUseOnly}
          onChange={(e) => onInUseOnlyChange(e.target.checked)}
        />
      </Field>
      <Button size="sm" variant="primary" disabled={running} onClick={() => void handleRefresh()}>
        {running ? t(language, "btnRefreshing") : t(language, "btnRefreshPrices")}
      </Button>
      <span className="text-xs text-muted">{t(language, "shownCount", { count: shownCount })}</span>
    </div>
  );
}

export type { SortKey };
