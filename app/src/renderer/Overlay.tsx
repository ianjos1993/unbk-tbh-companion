import { useStats } from "./lib/useStats";
import { useInventory } from "./lib/useInventory";
import { usePriceProgress, usePriceStatus } from "./lib/usePrices";
import { fmtCompact } from "./lib/format";
import { formatMoney } from "../core/steamPrice";
import { stageName, translateStageName } from "../core/stages";
import { IconButton } from "./components/ui/IconButton";
import { OverlayFrame } from "./components/ui/OverlayFrame";
import { useTbhContext } from "./context/tbhContext";
import { t } from "../core/i18n";

export function Overlay() {
  const { theme, language } = useTbhContext();
  const stats = useStats();
  const inv = useInventory();
  const priceStatus = usePriceStatus();
  const priceProgress = usePriceProgress();

  const currency = inv?.currency ?? priceStatus?.currency ?? "USD";
  const invValue = inv?.composition.valuedTotal ?? null;
  const pricing = priceStatus?.running ?? false;
  const pricingLabel = priceProgress
    ? `${language === "pt-BR" ? "precificando" : "pricing"} ${priceProgress.done}/${priceProgress.total}…`
    : t(language, "overlayPricing").trim();

  const xpUnit = language === "pt-BR" ? "XP/h" : "XP/hr";
  const goldUnit = language === "pt-BR" ? "ouro/h" : "gold/hr";

  return (
    <OverlayFrame className={`theme-${theme}`}>
      <div className="flex items-center justify-between">
        <span className="whitespace-nowrap text-[10px] font-bold tracking-wide text-muted">
          UnBK - TBH Companion
        </span>
        <div className="no-drag flex gap-1">
          <IconButton
            type="button"
            className="text-xs"
            title={
              language === "pt-BR" ? "Reiniciar estatísticas da sessão" : "Reset session stats"
            }
            onClick={() => window.tbh.reset()}
          >
            {"\u21bb"}
          </IconButton>
          <IconButton
            type="button"
            className="text-xs"
            title={t(language, "overlayTitleOpenFull")}
            onClick={() => window.tbh.showMain()}
          >
            {"\u2922"}
          </IconButton>
          <IconButton
            type="button"
            edge="end"
            className="text-xs"
            title={t(language, "overlayTitleClose")}
            onClick={() => window.tbh.closeOverlay()}
          >
            {"\u2715"}
          </IconButton>
        </div>
      </div>

      {!stats ? (
        <p className="m-0 text-muted">{t(language, "overlayConnecting")}</p>
      ) : (
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2.5">
            <p
              className="m-0 flex min-w-0 cursor-help items-baseline gap-1"
              title={t(language, "tipXpHour")}
            >
              <span className="text-2xl font-bold leading-none tabular-nums text-accent">
                {fmtCompact(stats.rollingRate)}
              </span>
              <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wider text-muted">
                {xpUnit}
              </span>
            </p>
            <p
              className="m-0 flex min-w-0 cursor-help items-baseline gap-1 text-right"
              title={t(language, "tipGoldHour")}
            >
              <span className="text-base font-semibold leading-none tabular-nums text-gold">
                {fmtCompact(stats.goldRate)}
              </span>
              <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wider text-muted">
                {goldUnit}
              </span>
            </p>
          </div>

          <p className="m-0 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[11px] tabular-nums text-muted">
            <span>{translateStageName(stageName(stats.stageKey, stats.stageWave), language)}</span>
            {inv && (
              <>
                <span className="opacity-55" aria-hidden>
                  ·
                </span>
                <span>
                  {language === "pt-BR" ? "Inv" : "Inv"}{" "}
                  {invValue !== null ? formatMoney(invValue, currency) : "—"}
                  {pricing && <span className="text-muted"> ({pricingLabel})</span>}
                </span>
              </>
            )}
          </p>
        </div>
      )}
    </OverlayFrame>
  );
}
