import { useEffect, useState } from "react";
import { STEAM_CURRENCIES } from "../../core/steamPrice";
import type {
  NotificationKindId,
  NotificationKindPreference,
} from "../../../shared/notificationCatalog";
import type { AppConfig, AppDataClearTarget, AppDataPaths } from "../../../shared/types";
import { reportIpcError } from "../lib/reportError";
import { Accordion } from "../components/ui/Accordion";
import { NotificationSoundAccordion } from "../components/NotificationKindRow";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Field } from "../components/ui/Field";
import { NumberInput } from "../components/ui/NumberInput";
import { Section } from "../components/ui/Section";
import { Select } from "../components/ui/Select";
import { TabHeader } from "../components/ui/TabHeader";
import { TabPage } from "../components/ui/TabPage";
import { useTbhContext } from "../context/tbhContext";
import { t } from "../../core/i18n";
import { playTimerReadySound, playTimerDropSound } from "../lib/audioEffects";

const CLEAR_ACTIONS: {
  target: AppDataClearTarget;
  label: string;
  detail: string;
  confirm: string;
}[] = [
  {
    target: "catalog",
    label: "Clear item catalog cache",
    detail: "gamedata.json, gear_levels.json",
    confirm:
      "Remove the downloaded item catalog and gear-level cache? The app will use bundled catalog data until you refresh again.",
  },
  {
    target: "prices",
    label: "Clear Steam Market prices",
    detail: "prices.*.json",
    confirm:
      "Remove all cached Steam Market prices? Inventory values will need to be fetched again from the Market tab.",
  },
  {
    target: "box-timers",
    label: "Reset stage boss chest tracker",
    detail: "box_timers.json",
    confirm:
      "Reset stage boss chest tracker timers and enabled routes to defaults? Active cooldowns will be cleared.",
  },
  {
    target: "session",
    label: "Clear session snapshot",
    detail: "session_state.json",
    confirm:
      "Clear the saved session snapshot and reset live stats? Your current session totals and history will start fresh.",
  },
  {
    target: "all-except-config",
    label: "Clear all except settings",
    detail: "All caches above; config.json is kept",
    confirm:
      "Clear all cached data except config.json? Catalog, prices, box timers, and live session stats will reset.",
  },
];

type SettingsPatch = Omit<AppConfig, "es3Password">;

function CacheActionRow({
  title,
  detail,
  missingHint,
  variant = "default",
  disabled,
  busy,
  onClear,
}: {
  title: string;
  detail: string;
  missingHint?: string;
  variant?: "default" | "danger";
  disabled?: boolean;
  busy?: boolean;
  onClear: () => void;
}) {
  return (
    <Card padding="compact" className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <strong className="text-[13px] font-semibold">{title}</strong>
        <span className="text-xs text-muted">{detail}</span>
        {missingHint ? <span className="text-xs text-muted">{missingHint}</span> : null}
      </div>
      <Button variant={variant} className="shrink-0" disabled={disabled} onClick={onClear}>
        {busy ? "Clearing…" : "Clear"}
      </Button>
    </Card>
  );
}

export function Settings() {
  const { language, setLanguage, setTheme } = useTbhContext();
  const [cfg, setCfg] = useState<AppConfig | null>(null);
  const [dataPaths, setDataPaths] = useState<AppDataPaths | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveBusy, setSaveBusy] = useState(false);
  const [browseBusy, setBrowseBusy] = useState(false);
  const [clearBusy, setClearBusy] = useState<AppDataClearTarget | null>(null);
  const [clearLogsBusy, setClearLogsBusy] = useState(false);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);

  useEffect(() => {
    async function loadDevices() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        for (const track of stream.getTracks()) {
          track.stop();
        }
      } catch (e) {
        console.warn("getUserMedia failed", e);
      }
      try {
        const devList = await navigator.mediaDevices.enumerateDevices();
        setDevices(devList.filter((d) => d.kind === "audiooutput"));
      } catch (e) {
        console.error("enumerateDevices failed", e);
      }
    }
    void loadDevices();
  }, []);

  async function refreshDataPaths(): Promise<void> {
    if (typeof window.tbh?.getDataPaths !== "function") return;
    try {
      setDataPaths(await window.tbh.getDataPaths());
    } catch (err) {
      reportIpcError(err);
    }
  }

  useEffect(() => {
    if (typeof window.tbh?.getConfig !== "function") {
      setLoadError(
        "Settings API is not loaded. Quit the app completely and start it again (after git pull, restart npm run dev too).",
      );
      return;
    }
    void window.tbh
      .getConfig()
      .then((c) => {
        setCfg(c);
        setLoadError(null);
      })
      .catch((err: unknown) => {
        reportIpcError(err);
        const text = err instanceof Error ? err.message : "Could not load settings.";
        setLoadError(text);
      });
    void refreshDataPaths();
  }, []);

  async function savePartial(
    patch: Partial<SettingsPatch>,
    successMessage?: string,
  ): Promise<AppConfig | null> {
    if (!cfg) return null;
    const prev = cfg;
    setCfg({ ...prev, ...patch });
    setSaveBusy(true);
    setMessage(null);
    try {
      const saved = await window.tbh.saveConfig(patch);
      setCfg(saved);
      if (patch.language) setLanguage(patch.language);
      if (patch.theme) setTheme(patch.theme);
      if (successMessage) setMessage(successMessage);
      return saved;
    } catch (err) {
      reportIpcError(err);
      setCfg(prev);
      setMessage("Failed to save settings.");
      return null;
    } finally {
      setSaveBusy(false);
    }
  }

  if (loadError) {
    return (
      <div className="flex flex-col gap-1.5">
        <h1 className="m-0 text-lg font-semibold">Settings</h1>
        <p className="m-0 text-muted">{loadError}</p>
      </div>
    );
  }

  if (!cfg) {
    return (
      <div className="flex flex-col gap-1.5">
        <h1 className="m-0 text-lg font-semibold">Settings</h1>
        <p className="m-0 text-muted">Loading...</p>
      </div>
    );
  }

  async function onBrowseSave() {
    if (typeof window.tbh?.pickSaveFile !== "function") {
      setMessage(
        language === "pt-BR"
          ? "O seletor de save não está carregado. Reinicie o app e tente novamente."
          : "Save picker is not loaded. Restart the app and try again.",
      );
      return;
    }
    setBrowseBusy(true);
    setMessage(null);
    try {
      const path = await window.tbh.pickSaveFile();
      if (path) {
        await savePartial(
          { savePath: path },
          language === "pt-BR" ? "Caminho do save atualizado." : "Save path updated.",
        );
      }
    } catch (err) {
      reportIpcError(err);
      setMessage(
        language === "pt-BR"
          ? "Não foi possível abrir o seletor de arquivo de save."
          : "Could not open the save file picker.",
      );
    } finally {
      setBrowseBusy(false);
    }
  }

  async function onClearDiagnosticLogs() {
    if (typeof window.tbh?.clearDiagnosticLogs !== "function") {
      setMessage(
        language === "pt-BR"
          ? "API de Diagnósticos não carregada. Reinicie o app e tente novamente."
          : "Diagnostics API is not loaded. Restart the app and try again.",
      );
      return;
    }
    const confirmMsg =
      language === "pt-BR"
        ? "Excluir arquivos de log de diagnóstico? Use isso se os logs estiverem muito grandes. O histórico de XP em CSV não será removido."
        : "Delete diagnostic log files? Use this if logs grow large. XP history CSV is not removed.";
    if (!window.confirm(confirmMsg)) {
      return;
    }

    setClearLogsBusy(true);
    setMessage(null);
    try {
      const result = await window.tbh.clearDiagnosticLogs();
      if (!result.ok) {
        setMessage(
          result.error ??
            (language === "pt-BR"
              ? "Não foi possível limpar os logs de diagnóstico."
              : "Could not clear diagnostic logs."),
        );
        return;
      }
      await refreshDataPaths();
      const count = result.cleared.length;
      setMessage(
        count > 0
          ? language === "pt-BR"
            ? `Limpo ${count} arquivo${count === 1 ? "" : "s"} de log.`
            : `Cleared ${count} log file${count === 1 ? "" : "s"}.`
          : language === "pt-BR"
            ? "Nada para limpar — arquivos de log já não existiam."
            : "Nothing to clear — log files were already missing.",
      );
    } catch (err) {
      reportIpcError(err, "settings-clear-logs");
      setMessage(
        language === "pt-BR"
          ? "Não foi possível limpar os logs de diagnóstico."
          : "Could not clear diagnostic logs.",
      );
    } finally {
      setClearLogsBusy(false);
    }
  }

  async function onClearCache(target: AppDataClearTarget, confirmText: string) {
    if (typeof window.tbh?.clearAppData !== "function") {
      setMessage(
        language === "pt-BR"
          ? "API de limpar cache não carregada. Reinicie o app e tente novamente."
          : "Clear-cache API is not loaded. Restart the app and try again.",
      );
      return;
    }
    if (!window.confirm(confirmText)) return;

    setClearBusy(target);
    setMessage(null);
    try {
      const result = await window.tbh.clearAppData(target);
      if (!result.ok) {
        setMessage(
          result.error ??
            (language === "pt-BR" ? "Não foi possível limpar o cache." : "Could not clear cache."),
        );
        return;
      }
      await refreshDataPaths();
      const count = result.cleared.length;
      setMessage(
        count > 0
          ? language === "pt-BR"
            ? `Limpo ${count} arquivo${count === 1 ? "" : "s"}.`
            : `Cleared ${count} file${count === 1 ? "" : "s"}.`
          : language === "pt-BR"
            ? "Nada para limpar — esses arquivos já não existiam."
            : "Nothing to clear — those files were already missing.",
      );
    } catch (err) {
      reportIpcError(err);
      setMessage(
        language === "pt-BR" ? "Não foi possível limpar o cache." : "Could not clear cache.",
      );
    } finally {
      setClearBusy(null);
    }
  }

  function pathEntryExists(target: AppDataClearTarget): boolean {
    if (!dataPaths) return false;
    if (target === "session" || target === "all-except-config") return true;
    return dataPaths.entries.find((e) => e.id === target)?.exists ?? false;
  }

  function showMissingHint(target: AppDataClearTarget): boolean {
    if (!dataPaths || target === "session" || target === "all-except-config") return false;
    return !pathEntryExists(target);
  }

  return (
    <TabPage>
      <TabHeader
        title={t(language, "tabSettings")}
        intro={
          language === "pt-BR"
            ? "Escolha onde o aplicativo lê o seu save e como as estatísticas em tempo real e preços se comportam. As alterações são salvas automaticamente."
            : "Choose where the app reads your save and how live stats and prices behave. Changes save automatically."
        }
      />

      <div className="flex max-w-md flex-col gap-3.5">
        <Section title={language === "pt-BR" ? "Arquivo de Save" : "Save file"}>
          <div className="flex flex-col gap-2">
            <span className="text-xs text-muted">
              {language === "pt-BR" ? "Arquivo de save atual" : "Current save file"}
            </span>
            <code className="break-all rounded-md border border-border bg-card px-2.5 py-1.5 text-xs text-muted">
              {cfg.savePath}
            </code>
            <Button disabled={browseBusy || saveBusy} onClick={() => void onBrowseSave()}>
              {browseBusy
                ? language === "pt-BR"
                  ? "Abrindo…"
                  : "Opening…"
                : language === "pt-BR"
                  ? "Buscar…"
                  : "Browse…"}
            </Button>
          </div>
        </Section>

        <Section title={language === "pt-BR" ? "Estatísticas em Tempo Real" : "Live stats"}>
          <div className="flex flex-col gap-3">
            <Field label={t(language, "pollIntervalLabel")}>
              <NumberInput
                min={1}
                defaultValue={cfg.pollIntervalSeconds}
                key={`poll-${cfg.pollIntervalSeconds}`}
                disabled={saveBusy}
                onBlur={(e) => {
                  const value = Math.max(1, Number(e.target.value) || 1);
                  if (value === cfg.pollIntervalSeconds) return;
                  void savePartial({ pollIntervalSeconds: value });
                }}
              />
            </Field>

            <Field
              label={t(language, "rollingWindowLabel")}
              hint={t(language, "rollingWindowHint")}
            >
              <NumberInput
                min={1}
                defaultValue={cfg.rollingWindowMinutes}
                key={`rolling-${cfg.rollingWindowMinutes}`}
                disabled={saveBusy}
                onBlur={(e) => {
                  const value = Math.max(1, Number(e.target.value) || 1);
                  if (value === cfg.rollingWindowMinutes) return;
                  if (!window.confirm(t(language, "settingsResetConfirm"))) {
                    e.target.value = String(cfg.rollingWindowMinutes);
                    return;
                  }
                  void savePartial(
                    { rollingWindowMinutes: value },
                    language === "pt-BR"
                      ? "A sessão de estatísticas foi reiniciada para a nova janela móvel."
                      : "Session stats were reset for the new rolling window.",
                  );
                }}
              />
            </Field>

            <Field label={t(language, "logHistoryCsvLabel")} checkbox>
              <input
                type="checkbox"
                checked={cfg.logHistoryCsv}
                disabled={saveBusy}
                onChange={(e) => void savePartial({ logHistoryCsv: e.target.checked })}
              />
            </Field>
          </div>
        </Section>

        <Section title={language === "pt-BR" ? "Mercado Steam" : "Steam Market"}>
          <Field label={t(language, "marketCurrencyLabel")}>
            <Select
              value={cfg.currency}
              disabled={saveBusy}
              onChange={(e) => void savePartial({ currency: e.target.value })}
            >
              {STEAM_CURRENCIES.map((c) => (
                <option key={c.iso} value={c.iso}>
                  {c.iso} - {c.label}
                </option>
              ))}
            </Select>
          </Field>
        </Section>

        <Section title={t(language, "themeLabel")}>
          <div className="flex flex-col gap-3">
            <Field label={t(language, "languageLabel")}>
              <Select
                value={cfg.language}
                disabled={saveBusy}
                onChange={(e) => void savePartial({ language: e.target.value as "en" | "pt-BR" })}
              >
                <option value="en">English</option>
                <option value="pt-BR">Português (Brasil)</option>
              </Select>
            </Field>

            <Field label={t(language, "themeLabel")}>
              <Select
                value={cfg.theme ?? "classic"}
                disabled={saveBusy}
                onChange={(e) => void savePartial({ theme: e.target.value as "classic" | "unbk" })}
              >
                <option value="classic">{t(language, "themeClassic")}</option>
                <option value="unbk">{t(language, "themeUnbk")}</option>
              </Select>
            </Field>
          </div>
        </Section>

        <Section title={language === "pt-BR" ? "Notificações" : "Notifications"}>
          <p className="m-0 text-xs text-muted">
            {language === "pt-BR"
              ? "Alertas sonoros são tocados no aplicativo quando ativados abaixo. Atualizações do app podem exibir notificações do Windows quando essa opção estiver ativa."
              : "Sound alerts play in the app when enabled below. App updates can show a Windows notification when that option is on."}
          </p>
          <div className="flex flex-col gap-3">
            <Field
              label={language === "pt-BR" ? "Ativar notificações" : "Enable notifications"}
              checkbox
            >
              <input
                type="checkbox"
                checked={cfg.notificationsEnabled}
                disabled={saveBusy}
                onChange={(e) => void savePartial({ notificationsEnabled: e.target.checked })}
              />
            </Field>

            <Field
              label={
                language === "pt-BR"
                  ? "Notificar quando houver atualização disponível"
                  : "Notify when an app update is available"
              }
              checkbox
              hint={
                !cfg.notificationsEnabled
                  ? language === "pt-BR"
                    ? "Ative as notificações acima primeiro."
                    : "Enable notifications above first."
                  : undefined
              }
            >
              <input
                type="checkbox"
                checked={cfg.notifyOnUpdateAvailable}
                disabled={!cfg.notificationsEnabled || saveBusy}
                onChange={(e) => void savePartial({ notifyOnUpdateAvailable: e.target.checked })}
              />
            </Field>

            <Accordion
              variant="panel"
              title={language === "pt-BR" ? "Sons de notificação" : "Notification sounds"}
            >
              <NotificationSoundAccordion
                prefs={cfg.notificationPrefs}
                disabled={!cfg.notificationsEnabled}
                saveBusy={saveBusy}
                onKindChange={(kindId: NotificationKindId, next: NotificationKindPreference) =>
                  void savePartial({
                    notificationPrefs: {
                      ...cfg.notificationPrefs,
                      [kindId]: next,
                    },
                  })
                }
              />
            </Accordion>
          </div>
        </Section>

        <Section
          title={
            language === "pt-BR"
              ? "Alertas Sonoros do Rastreador de Baús"
              : "Box Tracker Sound Alerts"
          }
        >
          <div className="flex flex-col gap-3">
            <Field label={t(language, "boxTimerReadySoundLabel")}>
              <div className="flex gap-2 w-full">
                <Select
                  value={cfg.boxTimerReadySound ?? "classic"}
                  disabled={saveBusy}
                  onChange={(e) => void savePartial({ boxTimerReadySound: e.target.value })}
                  style={{ flex: 1 }}
                >
                  <option value="classic">{t(language, "soundOptionClassic")}</option>
                  <option value="beep">{t(language, "soundOptionBeep")}</option>
                  <option value="retro">{t(language, "soundOptionRetro")}</option>
                  <option value="alarm">{t(language, "soundOptionAlarm")}</option>
                  <option value="laser">{t(language, "soundOptionLaser")}</option>
                  <option value="bubble">{t(language, "soundOptionBubble")}</option>
                  <option value="digital">{t(language, "soundOptionDigital")}</option>
                  <option value="magic">{t(language, "soundOptionMagic")}</option>
                  <option value="electric">{t(language, "soundOptionElectric")}</option>
                  <option value="none">{t(language, "soundOptionNone")}</option>
                </Select>
                <Button
                  disabled={cfg.boxTimerReadySound === "none"}
                  onClick={() =>
                    playTimerReadySound(
                      cfg.boxTimerReadySound ?? "classic",
                      0.5,
                      cfg.boxTimerAudioDevice ?? "default",
                    )
                  }
                  style={{ minWidth: "40px" }}
                >
                  ▶
                </Button>
              </div>
            </Field>

            <Field label={t(language, "boxTimerDropSoundLabel")}>
              <div className="flex gap-2 w-full">
                <Select
                  value={cfg.boxTimerDropSound ?? "classic"}
                  disabled={saveBusy}
                  onChange={(e) => void savePartial({ boxTimerDropSound: e.target.value })}
                  style={{ flex: 1 }}
                >
                  <option value="classic">{t(language, "soundOptionClassic")}</option>
                  <option value="beep">{t(language, "soundOptionBeep")}</option>
                  <option value="retro">{t(language, "soundOptionRetro")}</option>
                  <option value="alarm">{t(language, "soundOptionAlarm")}</option>
                  <option value="laser">{t(language, "soundOptionLaser")}</option>
                  <option value="bubble">{t(language, "soundOptionBubble")}</option>
                  <option value="digital">{t(language, "soundOptionDigital")}</option>
                  <option value="magic">{t(language, "soundOptionMagic")}</option>
                  <option value="electric">{t(language, "soundOptionElectric")}</option>
                  <option value="none">{t(language, "soundOptionNone")}</option>
                </Select>
                <Button
                  disabled={cfg.boxTimerDropSound === "none"}
                  onClick={() =>
                    playTimerDropSound(
                      cfg.boxTimerDropSound ?? "classic",
                      0.5,
                      cfg.boxTimerAudioDevice ?? "default",
                    )
                  }
                  style={{ minWidth: "40px" }}
                >
                  ▶
                </Button>
              </div>
            </Field>

            <Field
              label={language === "pt-BR" ? "Dispositivo de Saída de Áudio" : "Audio Output Device"}
            >
              <Select
                value={cfg.boxTimerAudioDevice ?? "default"}
                disabled={saveBusy}
                onChange={(e) => void savePartial({ boxTimerAudioDevice: e.target.value })}
              >
                <option value="default">
                  {language === "pt-BR" ? "Padrão do Sistema" : "System Default"}
                </option>
                {devices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Device (${d.deviceId.slice(0, 5)}...)`}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </Section>

        <Section title={language === "pt-BR" ? "Janela e Bandeja" : "Window & tray"}>
          <div className="flex flex-col gap-3">
            <Field label={t(language, "keepWindowTopmostLabel")} checkbox>
              <input
                type="checkbox"
                checked={cfg.startTopmost}
                disabled={saveBusy}
                onChange={(e) => void savePartial({ startTopmost: e.target.checked })}
              />
            </Field>
            <p className="m-0 text-xs text-muted">
              {language === "pt-BR"
                ? "Fechar a janela principal mantém o TBH Companion rodando na bandeja do sistema. Use Sair no menu da bandeja para fechar completamente."
                : "Closing the main window keeps TBH Companion running in the system tray. Use Quit from the tray menu to exit fully."}
            </p>
          </div>
        </Section>

        <Accordion
          variant="panel"
          title={
            language === "pt-BR"
              ? "Avançado — logs e dados em cache"
              : "Advanced — logs and cached data"
          }
        >
          <Section title={language === "pt-BR" ? "Diagnósticos" : "Diagnostics"}>
            <p className="m-0 text-xs text-muted">
              {language === "pt-BR"
                ? "Ao reportar um problema, você pode enviar o arquivo de log de diagnóstico das Configurações."
                : "When reporting an issue, you can send the diagnostic log file from Settings."}
            </p>
            {dataPaths ? (
              <p className="m-0 text-xs text-muted">
                <span>{language === "pt-BR" ? "Arquivo de log:" : "Log file:"}</span>{" "}
                <code className="break-all">{dataPaths.diagnosticLogPath}</code>
              </p>
            ) : (
              <p className="m-0 text-xs text-muted">
                {language === "pt-BR" ? "Carregando caminho do log…" : "Loading log path…"}
              </p>
            )}
            <CacheActionRow
              title={language === "pt-BR" ? "Limpar logs de diagnóstico" : "Clear diagnostic logs"}
              detail={
                language === "pt-BR"
                  ? "app.log, main.log (legado) e arquivos rotacionados"
                  : "app.log, main.log (legacy), and rotated archives"
              }
              disabled={
                clearLogsBusy ||
                Boolean(clearBusy) ||
                !dataPaths?.entries.find((e) => e.id === "diagnostic-log")?.exists
              }
              busy={clearLogsBusy}
              onClear={() => void onClearDiagnosticLogs()}
            />
          </Section>

          <Section title={language === "pt-BR" ? "Dados e Cache" : "Data & cache"}>
            <p className="m-0 text-xs text-muted">
              {language === "pt-BR"
                ? "Dados de catálogo, preços e rastreador em cache ficam na pasta de dados do usuário. config.json nunca é removido por essas ações."
                : "Cached catalog, prices, and tracker data live in your app user-data folder. config.json is never removed by these actions."}
            </p>
            {dataPaths ? (
              <p className="m-0 text-xs text-muted">
                <span>{language === "pt-BR" ? "Pasta:" : "Folder:"}</span>{" "}
                <code className="break-all">{dataPaths.userDataDir}</code>
              </p>
            ) : (
              <p className="m-0 text-xs text-muted">
                {language === "pt-BR" ? "Carregando caminhos do cache…" : "Loading cache paths…"}
              </p>
            )}

            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {CLEAR_ACTIONS.map((action) => {
                const hasData = pathEntryExists(action.target);
                const isBusy = clearBusy === action.target;
                const isDanger = action.target === "all-except-config";

                let label = action.label;
                let detail = action.detail;
                let confirm = action.confirm;

                if (language === "pt-BR") {
                  if (action.target === "catalog") {
                    label = "Limpar cache do catálogo de itens";
                    detail = "gamedata.json, gear_levels.json";
                    confirm =
                      "Remover o catálogo de itens baixado e o cache de níveis de equipamentos? O aplicativo usará os dados de catálogo embutidos até que você os atualize novamente.";
                  } else if (action.target === "prices") {
                    label = "Limpar preços do Mercado Steam";
                    detail = "prices.*.json";
                    confirm =
                      "Remover todos os preços em cache do Mercado Steam? Os valores do inventário precisarão ser buscados novamente na aba Mercado.";
                  } else if (action.target === "box-timers") {
                    label = "Resetar rastreador de baús de chefes de fase";
                    detail = "box_timers.json";
                    confirm =
                      "Resetar os cronômetros do rastreador de baús e rotas ativas para os padrões? Cooldowns ativos serão limpos.";
                  } else if (action.target === "session") {
                    label = "Limpar snapshot da sessão";
                    detail = "session_state.json";
                    confirm =
                      "Limpar o snapshot da sessão salva e reiniciar as estatísticas em tempo real? Seus totais e histórico da sessão atual recomeçarão do zero.";
                  } else if (action.target === "all-except-config") {
                    label = "Limpar tudo exceto configurações";
                    detail = "Todos os caches acima; config.json é mantido";
                    confirm =
                      "Limpar todos os dados em cache exceto o arquivo config.json? Catálogo, preços, timers de baús e estatísticas da sessão serão resetados.";
                  }
                }

                return (
                  <li key={action.target} className="list-none">
                    <CacheActionRow
                      title={label}
                      detail={detail}
                      missingHint={
                        showMissingHint(action.target)
                          ? language === "pt-BR"
                            ? "Nada em cache ainda."
                            : "Nothing cached yet."
                          : undefined
                      }
                      variant={isDanger ? "danger" : "default"}
                      disabled={Boolean(clearBusy) || !hasData}
                      busy={isBusy}
                      onClear={() => void onClearCache(action.target, confirm)}
                    />
                  </li>
                );
              })}
            </ul>
          </Section>
        </Accordion>

        {message && <p className="m-0 text-[13px] text-accent">{message}</p>}
      </div>
    </TabPage>
  );
}
