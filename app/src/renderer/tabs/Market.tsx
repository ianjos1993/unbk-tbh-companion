import { useState } from "react";
import { STEAM_CURRENCIES } from "../../core/steamPrice";
import { useLastPriceRefreshMessage, usePriceStatus, usePriceActions } from "../lib/usePrices";
import { formatPriceRefreshMessage } from "../lib/formatPriceRefreshMessage";
import { reportIpcError } from "../lib/reportError";
import { SteamPriceProgress } from "../components/market/SteamPriceProgress";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Field } from "../components/ui/Field";
import { Select } from "../components/ui/Select";
import { TabHeader } from "../components/ui/TabHeader";
import { TabPage } from "../components/ui/TabPage";
import { useTbhContext } from "../context/tbhContext";
import { t } from "../../core/i18n";

function fmtAge(iso: string | null, lang: string): string {
  if (!iso) return lang === "pt-BR" ? "nunca" : "never";
  const secs = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (secs < 60) return lang === "pt-BR" ? `${secs}s atrás` : `${secs}s ago`;
  if (secs < 3600)
    return lang === "pt-BR" ? `${Math.floor(secs / 60)}m atrás` : `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400)
    return lang === "pt-BR"
      ? `${Math.floor(secs / 3600)}h atrás`
      : `${Math.floor(secs / 3600)}h ago`;
  return lang === "pt-BR"
    ? `${Math.floor(secs / 86400)}d atrás`
    : `${Math.floor(secs / 86400)}d ago`;
}

function formatStatusLine(
  status: NonNullable<ReturnType<typeof usePriceStatus>>,
  lang: string,
): string {
  const { ownedTargets, freshCount, staleCount } = status;
  if (ownedTargets === 0) {
    return lang === "pt-BR"
      ? "Nenhum item precificável no inventário ainda"
      : "No priceable items in inventory yet";
  }
  const stalePart =
    staleCount > 0
      ? lang === "pt-BR"
        ? ` · ${staleCount} precisam de atualização`
        : ` · ${staleCount} need update`
      : "";
  return lang === "pt-BR"
    ? `${freshCount} de ${ownedTargets} itens precificados${stalePart}`
    : `${freshCount} of ${ownedTargets} items priced${stalePart}`;
}

export function Market() {
  const { language } = useTbhContext();
  const status = usePriceStatus();
  const lastMessage = useLastPriceRefreshMessage();
  const { setPriceStatus, clearPriceProgress, clearLastPriceRefreshMessage } = usePriceActions();
  const [localMessage, setLocalMessage] = useState<string | null>(null);
  const running = status?.running ?? false;

  const message = localMessage ?? lastMessage;

  async function onCurrencyChange(iso: string) {
    const s = await window.tbh.setCurrency(iso);
    setPriceStatus(s);
    setLocalMessage(null);
    clearLastPriceRefreshMessage();
    clearPriceProgress();
  }

  async function onRefresh(force: boolean) {
    setLocalMessage(null);
    clearLastPriceRefreshMessage();
    clearPriceProgress();
    try {
      const res = await window.tbh.refreshPrices(force);
      if (res.queued || res.noop || !res.ok) {
        setPriceStatus(res.status);
        setLocalMessage(
          formatPriceRefreshMessage({
            ...res,
            ownedTargets: res.status.ownedTargets,
          }),
        );
      } else {
        setPriceStatus(res.status);
      }
    } catch (err) {
      reportIpcError(err, "market-refresh");
      setLocalMessage(
        language === "pt-BR"
          ? "Falha ao atualizar — verifique sua conexão e tente novamente."
          : "Refresh failed — check your connection and try again.",
      );
    }
  }

  const ownedTargets = status?.ownedTargets ?? 0;
  const showEmptyHint = ownedTargets === 0 && !running;

  return (
    <TabPage>
      <TabHeader
        title={language === "pt-BR" ? "Preços do Mercado" : "Market prices"}
        intro={
          language === "pt-BR"
            ? "Preços do Mercado da Comunidade Steam na moeda escolhida. Os preços são atualizados em segundo plano; o app aguarda se a Steam aplicar limite de requisições."
            : "Steam Community Market prices in your chosen currency. Prices refresh in the background; the app waits if Steam rate-limits requests."
        }
      />

      <div className="flex flex-col gap-3.5">
        <ul className="m-0 list-disc pl-[18px] text-muted [&>li]:mb-1">
          <li>
            {language === "pt-BR"
              ? "Use quando as colunas de valor do Inventário mostrarem traços ou preços desatualizados."
              : "Use when Inventory value columns show dashes or prices look stale."}
          </li>
          <li>
            {language === "pt-BR"
              ? "Altere a moeda aqui ou em Configurações — ambas ficam sincronizadas."
              : "Change currency here or in Settings — both stay in sync."}
          </li>
          <li>
            {language === "pt-BR"
              ? "Forçar atualização completa reprecifica tudo, ignorando o cache de 24 horas."
              : "Force full refresh re-prices everything, ignoring the 24-hour cache."}
          </li>
        </ul>

        {showEmptyHint && (
          <Card padding="compact" className="text-muted">
            {language === "pt-BR"
              ? "Nenhum preço em cache ainda. Abra o Inventário com o jogo em execução, ou atualize aqui quando possuir materiais negociáveis ou equipamentos Lendário+."
              : "No prices cached yet. Open Inventory while the game is running, or refresh here once you own tradable materials or Legendary+ gear."}
          </Card>
        )}

        <div className="flex flex-wrap items-end gap-2.5">
          <Field label={t(language, "marketCurrencyLabel")}>
            <Select
              value={status?.currency ?? "USD"}
              disabled={running}
              onChange={(e) => void onCurrencyChange(e.target.value)}
            >
              {STEAM_CURRENCIES.map((c) => (
                <option key={c.iso} value={c.iso}>
                  {c.iso} - {c.label}
                </option>
              ))}
            </Select>
          </Field>

          {!running ? (
            <>
              <Button variant="primary" onClick={() => void onRefresh(false)}>
                {language === "pt-BR" ? "Atualizar preços" : "Refresh prices"}
              </Button>
              <Button
                title={
                  language === "pt-BR"
                    ? "Reprecifica tudo, ignorando o cache de 24h"
                    : "Re-price everything, ignoring the 24h cache"
                }
                onClick={() => void onRefresh(true)}
              >
                {language === "pt-BR" ? "Forçar atualização completa" : "Force full refresh"}
              </Button>
            </>
          ) : null}
        </div>

        <div className="flex items-baseline gap-4 text-[13px]">
          <span>{status ? formatStatusLine(status, language) : "—"}</span>
          <span className="text-muted">
            {language === "pt-BR" ? "moeda" : "currency"} {status?.currency ?? "-"}
          </span>
          <span className="text-muted">
            {language === "pt-BR" ? "atualizado" : "updated"}{" "}
            {fmtAge(status?.fetchedUtc ?? null, language)}
          </span>
        </div>

        <SteamPriceProgress variant="full" />

        {message && <p className="m-0 text-[13px]">{message}</p>}
      </div>
    </TabPage>
  );
}
