import { useEffect, useState } from "react";
import type { AppConfig } from "../../../shared/types";
import { useBoxTimers } from "../lib/useBoxTimers";
import { reportIpcError } from "../lib/reportError";
import {
  applyTrackerPreset,
  enabledCatalogEntries,
  normalizeBoxTrackerSortOrder,
  toggleTrackedLevel,
  TRACKER_LEVEL_CHIP_GRID_CLASS,
  TRACKER_LEVEL_CHIP_WIDTH_CLASS,
  TRACKER_PRESETS,
} from "../lib/boxTrackerUi";
import { TrackerConfigRow } from "./TrackerConfigRow";
import { Button } from "./ui/Button";
import { Field } from "./ui/Field";
import { PanelSection } from "./ui/PanelSection";
import { Select } from "./ui/Select";
import { cn } from "../lib/cn";
import { useTbhContext } from "../context/tbhContext";

export function ChestsTrackerPanel() {
  const state = useBoxTimers();
  const { language } = useTbhContext();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const getPresetLabel = (label: string): string => {
    if (language !== "pt-BR") return label;
    if (label === "Starter") return "Iniciante";
    if (label === "Mid") return "Médio";
    if (label === "Late") return "Avançado";
    return label;
  };

  useEffect(() => {
    if (typeof window.tbh?.getConfig !== "function") return;
    void window.tbh
      .getConfig()
      .then((config: AppConfig) => setNotificationsEnabled(config.notificationsEnabled))
      .catch((err: unknown) => reportIpcError(err));
  }, []);

  if (!state) {
    return (
      <section
        aria-labelledby="stage-chest-tracker-heading"
        className="flex flex-col gap-2 rounded-lg border border-border bg-panel/50 p-3.5"
      >
        <h2 id="stage-chest-tracker-heading" className="m-0 text-base font-semibold">
          {language === "pt-BR" ? "Rastreador de drops de chefes" : "Stage boss chest tracker"}
        </h2>
        <p className="m-0 text-xs text-muted">
          {language === "pt-BR" ? "Carregando configurações…" : "Loading tracker settings…"}
        </p>
      </section>
    );
  }

  const enabledEntries = enabledCatalogEntries(state.catalog);

  return (
    <section
      aria-labelledby="stage-chest-tracker-heading"
      className="flex flex-col gap-3 rounded-lg border border-border bg-panel/50 p-3.5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h2 id="stage-chest-tracker-heading" className="m-0 text-base font-semibold">
            {language === "pt-BR" ? "Rastreador de drops de chefes" : "Stage boss chest tracker"}
          </h2>
          <p className="m-0 mt-1 max-w-prose text-xs leading-relaxed text-muted">
            {language === "pt-BR"
              ? "Acompanhe os drops raros de chefes de fase e os cooldowns enquanto farma. Os temporizadores iniciam no overlay ou automaticamente quando o Player.log registra um drop. Baús comuns e raros compartilham o mesmo cooldown — mantenha seus baús comuns cheios para não bloquear um drop raro."
              : "Track rare stage boss drops and cooldowns while farming. Timers start from the overlay or automatically when Player.log records a drop. Common and rare chest slots share one cooldown — keep your common chests full so a rare drop is not blocked."}
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          className="shrink-0"
          onClick={() => window.tbh.openBoxTracker()}
        >
          {language === "pt-BR" ? "Abrir overlay" : "Open overlay"}
        </Button>
      </div>

      {!notificationsEnabled ? (
        <p className="m-0 text-xs text-muted">
          {language === "pt-BR"
            ? "Ative os sons de notificação nas Configurações (Baú pronto) para ouvir quando os cooldowns rastreados terminarem."
            : "Enable notification sounds in Settings (Chest ready) to hear when tracked cooldowns finish."}
        </p>
      ) : null}

      <PanelSection title={language === "pt-BR" ? "Exibição do overlay" : "Overlay display"}>
        <Field
          label={language === "pt-BR" ? "Mostrar primeiro no overlay" : "Show first in overlay"}
          hint={
            language === "pt-BR"
              ? "Controla a ordem das seções no overlay de chefes."
              : "Controls section order in the stage boss overlay."
          }
        >
          <Select
            className="max-w-xs"
            value={state.sortOrder}
            onChange={(e) =>
              void window.tbh.setBoxTrackerSortOrder(normalizeBoxTrackerSortOrder(e.target.value))
            }
          >
            <option value="cooldown-first">
              {language === "pt-BR" ? "Em cooldown" : "On cooldown"}
            </option>
            <option value="ready-first">
              {language === "pt-BR" ? "Pronto para marcar" : "Ready to mark"}
            </option>
          </Select>
        </Field>
      </PanelSection>

      <PanelSection title={language === "pt-BR" ? "Níveis para rastrear" : "Levels to track"}>
        <div className="flex flex-wrap gap-1">
          {TRACKER_PRESETS.map((preset) => (
            <Button
              key={preset.label}
              size="sm"
              variant="ghost"
              title={preset.title}
              onClick={() => applyTrackerPreset(preset.levels, state.catalog)}
            >
              {getPresetLabel(preset.label)}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onClick={() => void window.tbh.setBoxTrackerBoxes([])}>
            {language === "pt-BR" ? "Limpar" : "Clear"}
          </Button>
        </div>
        <div className={cn("mt-1.5 grid gap-1", TRACKER_LEVEL_CHIP_GRID_CLASS)}>
          {state.catalog.map((entry) => (
            <button
              key={entry.boxId}
              type="button"
              className={cn(
                "box-border cursor-pointer rounded-full border px-1 py-0.5 text-center text-[10px] font-semibold leading-tight break-words whitespace-normal",
                TRACKER_LEVEL_CHIP_WIDTH_CLASS,
                entry.enabled
                  ? "border-accent bg-ideal/15 text-accent"
                  : "border-border bg-card text-muted hover:border-muted hover:text-fg",
              )}
              title={`${entry.idealStageLabel} · ${entry.dropStageRangeLabel}${
                entry.enabled
                  ? language === "pt-BR"
                    ? " — rastreando"
                    : " — tracking"
                  : language === "pt-BR"
                    ? " — clique para rastrear"
                    : " — tap to track"
              }`}
              onClick={() => toggleTrackedLevel(entry, state.catalog)}
            >
              Lv{entry.level}
            </button>
          ))}
        </div>
      </PanelSection>

      {enabledEntries.length === 0 ? (
        <p className="m-0 text-xs text-muted">
          {language === "pt-BR"
            ? "Escolha pelo menos um nível acima para definir cooldowns e ver as fases de farm."
            : "Pick at least one level above to set cooldowns and view farm stages."}
        </p>
      ) : (
        <PanelSection
          title={language === "pt-BR" ? "Configurações por nível" : "Per-level settings"}
        >
          <div className="grid grid-cols-1 gap-2 min-[640px]:grid-cols-2">
            {enabledEntries.map((entry) => (
              <TrackerConfigRow
                key={entry.boxId}
                entry={entry}
                defaultCooldownSeconds={state.defaultCooldownSeconds}
                notificationsEnabled={notificationsEnabled}
              />
            ))}
          </div>
        </PanelSection>
      )}
    </section>
  );
}
