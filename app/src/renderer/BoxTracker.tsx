import { useEffect, useRef, useState } from "react";
import { useBoxTimers, fmtTimer } from "./lib/useBoxTimers";
import { stageName } from "../core/stages";
import type { BoxTimerCatalogEntry, BoxTimerRow } from "../../shared/types";
import { useTbhContext } from "./context/tbhContext";
import { t, type Language } from "../core/i18n";
import { playTimerReadySound, playTimerDropSound } from "./lib/audioEffects";

const PRESETS: { label: string; levels: number[] }[] = [
  { label: "Starter", levels: [1, 2, 3, 4, 5, 6, 7] },
  { label: "Mid", levels: [15, 20, 30] },
  { label: "Late", levels: [40, 50, 65, 80] },
];

function enabledIds(catalog: BoxTimerCatalogEntry[]): number[] {
  return catalog.filter((e) => e.enabled).map((e) => e.boxId);
}

function toggleLevel(entry: BoxTimerCatalogEntry, catalog: BoxTimerCatalogEntry[]): void {
  const current = enabledIds(catalog);
  if (entry.enabled) {
    void window.tbh.setBoxTrackerBoxes(current.filter((id) => id !== entry.boxId));
  } else {
    void window.tbh.setBoxTrackerBoxes([...current, entry.boxId]);
  }
}

function applyPreset(levels: number[], catalog: BoxTimerCatalogEntry[]): void {
  const ids = catalog
    .filter((e) => e.level != null && levels.includes(e.level))
    .map((e) => e.boxId);
  void window.tbh.setBoxTrackerBoxes(ids);
}

function trackLevelsSummary(catalog: BoxTimerCatalogEntry[], language: Language): string {
  const levels = catalog.filter((e) => e.enabled).map((e) => e.level);
  if (levels.length === 0) return language === "pt-BR" ? "Nenhum" : "None";
  if (levels.length <= 5) return levels.map((l) => `Lv${l}`).join(", ");
  return language === "pt-BR" ? `${levels.length} níveis` : `${levels.length} levels`;
}

function fmtFarmingTime(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m < 60) {
    return `${m}m ${s}s`;
  }
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return `${h}h ${remM}m`;
}

function BoxTimerCard({ row, language }: { row: BoxTimerRow; language: Language }) {
  const rowClass = [
    "box-row",
    row.status === "cooldown" ? "box-row-cooldown" : "box-row-ready",
    row.atIdealStage ? "box-row-here" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <li className={rowClass}>
      <div className="box-row-top">
        <div className="box-row-head">
          <span className="box-name">Lv{row.level ?? "?"}</span>
          <span className="box-lv">{row.idealStageLabel}</span>
        </div>
        <span className={`box-status-pill ${row.status}`}>
          {row.status === "cooldown"
            ? fmtTimer(row.remainingSeconds)
            : t(language, "boxStatusReady")}
        </span>
      </div>
      {row.status === "cooldown" ? (
        <>
          <div className="progress-bar compact">
            <div className="progress-fill blue" style={{ width: `${row.progress * 100}%` }} />
          </div>
          {row.lastFarmTimeSeconds > 0 && (
            <div
              className="box-row-farming-time"
              style={{
                marginTop: "4px",
                fontSize: "11px",
                display: "flex",
                justifyContent: "space-between",
                color: "var(--muted)",
              }}
            >
              <span>{language === "pt-BR" ? "Último drop:" : "Last drop:"}</span>
              <span style={{ fontWeight: 600, color: "var(--fg)" }}>
                {fmtFarmingTime(row.lastFarmTimeSeconds)}
                {row.lastClearCount > 0
                  ? ` (${row.lastClearCount} ${language === "pt-BR" ? "voltas" : "clears"})`
                  : ""}
              </span>
            </div>
          )}
          <div className="box-row-actions">
            <span className="timer-hint muted small">{t(language, "boxStatusCooldown")}</span>
            <button
              type="button"
              className="btn small-btn ghost-btn"
              onClick={() => void window.tbh.clearBoxTimer(row.boxId)}
            >
              {t(language, "boxTimerReset")}
            </button>
          </div>
        </>
      ) : (
        <>
          {row.farmTimeSeconds > 0 && (
            <div
              className="box-row-farming-time"
              style={{
                marginTop: "4px",
                fontSize: "11px",
                display: "flex",
                justifyContent: "space-between",
                color: "var(--muted)",
              }}
            >
              <span>{language === "pt-BR" ? "Sem drop:" : "No drop:"}</span>
              <span style={{ fontWeight: 600, color: "var(--fg)" }}>
                {fmtFarmingTime(row.farmTimeSeconds)}
                {row.clearCount > 0
                  ? ` (${row.clearCount} ${language === "pt-BR" ? "voltas" : "clears"})`
                  : ""}
              </span>
            </div>
          )}
          <button
            type="button"
            className="btn dropped-btn ready-btn"
            onClick={() => void window.tbh.markBoxDropped(row.boxId)}
          >
            {t(language, "boxTimerDropped")}
          </button>
        </>
      )}
    </li>
  );
}

export function BoxTracker() {
  const state = useBoxTimers();
  const { language, theme, config } = useTbhContext();
  const prevState = useRef<typeof state>(null);

  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem("tbh_box_tracker_sound");
    return saved !== "false";
  });

  const [volume, setVolume] = useState(() => {
    const saved = localStorage.getItem("tbh_box_tracker_volume");
    return saved !== null ? Number(saved) : 0.5;
  });

  const [flashType, setFlashType] = useState<"red" | "green" | null>(null);
  const flashTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      localStorage.setItem("tbh_box_tracker_sound", String(next));
      return next;
    });
  };

  const updateVolume = (val: number) => {
    setVolume(val);
    localStorage.setItem("tbh_box_tracker_volume", String(val));
  };

  const triggerFlash = (type: "red" | "green") => {
    if (flashTimeoutRef.current) clearTimeout(flashTimeoutRef.current);
    setFlashType(null);
    setTimeout(() => {
      setFlashType(type);
      flashTimeoutRef.current = setTimeout(() => {
        setFlashType(null);
      }, 1200);
    }, 10);
  };

  useEffect(() => {
    if (state && prevState.current) {
      const becameReady = state.rows.some((row) => {
        const prevRow = prevState.current?.rows.find((r) => r.boxId === row.boxId);
        return prevRow && prevRow.status === "cooldown" && row.status === "ready";
      });
      if (becameReady) {
        if (soundEnabled) {
          void playTimerReadySound(
            config?.boxTimerReadySound ?? "classic",
            volume,
            config?.boxTimerAudioDevice ?? "default",
          );
        }
        triggerFlash("green");
      }

      const droppedRows = state.rows.filter((row) => {
        const prevRow = prevState.current?.rows.find((r) => r.boxId === row.boxId);
        return prevRow && prevRow.status === "ready" && row.status === "cooldown";
      });
      if (droppedRows.length > 0) {
        if (soundEnabled) {
          void playTimerDropSound(
            config?.boxTimerDropSound ?? "classic",
            volume,
            config?.boxTimerAudioDevice ?? "default",
          );
        }
        triggerFlash("red");
      }
    }
    prevState.current = state;
  }, [state, soundEnabled, volume, config]);

  if (!state) {
    return (
      <div className="box-tracker">
        <p className="muted overlay-msg">{t(language, "loadingText")}</p>
      </div>
    );
  }

  const currentLabel = stageName(state.currentStageKey);
  const cooldownRows = state.rows.filter((r) => r.status === "cooldown");
  const readyRows = state.rows.filter((r) => r.status === "ready");
  const levelsSummary = trackLevelsSummary(state.catalog, language);

  const getPresetLabel = (label: string): string => {
    if (label === "Starter") return language === "pt-BR" ? "Iniciante" : "Starter";
    if (label === "Mid") return language === "pt-BR" ? "Médio" : "Mid";
    if (label === "Late") return language === "pt-BR" ? "Avançado" : "Late";
    return label;
  };

  const getPresetTitle = (label: string): string => {
    if (label === "Starter")
      return t(language, "boxTrackerPresetTitle", {
        start: 1,
        end: 7,
        extra: language === "pt-BR" ? "(chefes do Ato 1)" : "(Act 1 bosses)",
      });
    if (label === "Mid")
      return t(language, "boxTrackerPresetTitle", { start: 15, end: 30, extra: "" });
    if (label === "Late")
      return t(language, "boxTrackerPresetTitle", { start: 40, end: 80, extra: "" });
    return "";
  };

  let disclaimer = state.disclaimer;
  if (disclaimer && language === "pt-BR") {
    disclaimer =
      "Cronômetros são aproximados. O tempo de recarga de 12 minutos começa quando a caixa cai ou é reiniciada.";
  }

  const { sessionDrops } = state;

  return (
    <div className={`box-tracker theme-${theme}`}>
      {flashType && <div className={`window-flash flash-${flashType}`} />}
      <div className="overlay-bar box-tracker-bar">
        <span className="overlay-title drag-handle">{t(language, "boxTrackerTitle")}</span>
        <div className="overlay-actions no-drag">
          <div className="volume-control-wrap">
            <button
              type="button"
              className="icon-btn"
              title={
                soundEnabled
                  ? language === "pt-BR"
                    ? "Desativar som"
                    : "Mute sound"
                  : language === "pt-BR"
                    ? "Ativar som"
                    : "Unmute sound"
              }
              onClick={toggleSound}
            >
              {soundEnabled ? "\ud83d\udd0a" : "\ud83d\udd07"}
            </button>
            {soundEnabled && (
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={(e) => updateVolume(Number(e.target.value))}
                className="volume-slider"
                title={
                  language === "pt-BR"
                    ? `Volume: ${Math.round(volume * 100)}%`
                    : `Volume: ${Math.round(volume * 100)}%`
                }
              />
            )}
          </div>
          <button
            type="button"
            className="icon-btn"
            title={t(language, "boxTimerTitleOpenFull")}
            onClick={() => window.tbh.showMain()}
          >
            {"\u2922"}
          </button>
          <button
            type="button"
            className="icon-btn"
            title={t(language, "boxTimerTitleClose")}
            onClick={() => window.tbh.closeBoxTracker()}
          >
            {"\u2715"}
          </button>
        </div>
      </div>

      <div className="box-tracker-summary no-drag">
        <span className="summary-chip cooldown">
          {t(language, "boxTrackerSummaryCooling", { count: state.cooldownCount })}
        </span>
        <span className="summary-chip ready">
          {t(language, "boxTrackerSummaryReady", { count: state.readyCount })}
        </span>
        <span className="summary-chip muted">
          {t(language, "boxTrackerSummaryStage", { stage: currentLabel })}
        </span>
      </div>

      <details className="session-drops-details no-drag">
        <summary className="session-drops-toggle">
          <span>
            {language === "pt-BR"
              ? `Drops na Sessão: ${sessionDrops.total}${sessionDrops.paused ? " (Pausado)" : ""}`
              : `Session Drops: ${sessionDrops.total}${sessionDrops.paused ? " (Paused)" : ""}`}
          </span>
          <div className="session-drops-actions">
            <button
              type="button"
              className="btn small-btn ghost-btn session-pause-btn"
              onClick={(e) => {
                e.stopPropagation();
                void window.tbh.setSessionDropsPaused(!sessionDrops.paused);
              }}
            >
              {sessionDrops.paused
                ? language === "pt-BR"
                  ? "Retomar"
                  : "Resume"
                : language === "pt-BR"
                  ? "Pausar"
                  : "Pause"}
            </button>
            <button
              type="button"
              className="btn small-btn ghost-btn session-reset-btn"
              onClick={(e) => {
                e.stopPropagation();
                void window.tbh.resetSessionDrops();
              }}
            >
              {language === "pt-BR" ? "Reiniciar" : "Reset"}
            </button>
          </div>
        </summary>
        <div className="session-drops-body">
          {sessionDrops.total === 0 ? (
            <p className="muted small session-empty-msg">
              {language === "pt-BR"
                ? "Nenhum baú dropado nesta sessão."
                : "No chests dropped in this session."}
            </p>
          ) : (
            <div className="session-drops-grid">
              <div className="session-drops-row">
                <span className="session-drops-label common-label">
                  {language === "pt-BR" ? "Branco" : "White"}
                </span>
                <span className="session-drops-val">{sessionDrops.common}</span>
              </div>
              <div className="session-drops-row">
                <span className="session-drops-label rare-label">
                  {language === "pt-BR" ? "Azul" : "Blue"}
                </span>
                <span className="session-drops-val">{sessionDrops.stageBoss}</span>
              </div>
              <div className="session-drops-row">
                <span className="session-drops-label act-label">
                  {language === "pt-BR" ? "Vermelho (Chefe)" : "Red (Boss)"}
                </span>
                <span className="session-drops-val">{sessionDrops.actBoss}</span>
              </div>
              {Object.entries(sessionDrops.byLevelAndGrade ?? {})
                .sort((a, b) => {
                  const [lvA, gradeA] = a[0].split("_");
                  const [lvB, gradeB] = b[0].split("_");
                  return Number(lvA) - Number(lvB) || gradeA.localeCompare(gradeB);
                })
                .map(([key, count]) => {
                  const [lv, grade] = key.split("_");
                  let labelClass = "common-label";
                  let labelText = `Lv${lv} ${language === "pt-BR" ? "Branco" : "White"}`;
                  if (grade === "UNCOMMON") {
                    labelClass = "uncommon-label";
                    labelText = `Lv${lv} ${language === "pt-BR" ? "Verde" : "Green"}`;
                  } else if (grade === "RARE") {
                    labelClass = "rare-label";
                    labelText = `Lv${lv} ${language === "pt-BR" ? "Azul" : "Blue"}`;
                  } else if (grade === "LEGENDARY") {
                    labelClass = "act-label";
                    labelText = `Lv${lv} ${language === "pt-BR" ? "Vermelho" : "Red"}`;
                  } else if (grade === "IMMORTAL") {
                    labelClass = "immortal-label";
                    labelText = `Lv${lv} ${language === "pt-BR" ? "Imortal" : "Immortal"}`;
                  } else if (grade === "ARCANA") {
                    labelClass = "arcana-label";
                    labelText = `Lv${lv} ${language === "pt-BR" ? "Arcano" : "Arcana"}`;
                  } else if (grade === "BEYOND") {
                    labelClass = "beyond-label";
                    labelText = `Lv${lv} ${language === "pt-BR" ? "Além" : "Beyond"}`;
                  } else if (grade === "CELESTIAL") {
                    labelClass = "celestial-label";
                    labelText = `Lv${lv} ${language === "pt-BR" ? "Celestial" : "Celestial"}`;
                  } else if (grade === "DIVINE") {
                    labelClass = "divine-label";
                    labelText = `Lv${lv} ${language === "pt-BR" ? "Divino" : "Divine"}`;
                  } else if (grade === "COSMIC") {
                    labelClass = "cosmic-label";
                    labelText = `Lv${lv} ${language === "pt-BR" ? "Cósmico" : "Cosmic"}`;
                  }
                  return (
                    <div key={key} className="session-drops-row">
                      <span className={`session-drops-label ${labelClass}`}>{labelText}</span>
                      <span className="session-drops-val">{count}</span>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </details>

      <details className="box-level-picker no-drag">
        <summary className="box-level-picker-toggle">
          <span>{t(language, "boxTrackerTrackLevels")}</span>
          <span className="box-level-picker-summary muted">{levelsSummary}</span>
        </summary>
        <div className="box-level-picker-body">
          <div className="box-preset-row">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className="btn small-btn ghost-btn preset-btn"
                title={getPresetTitle(p.label)}
                onClick={() => applyPreset(p.levels, state.catalog)}
              >
                {getPresetLabel(p.label)}
              </button>
            ))}
            <button
              type="button"
              className="btn small-btn ghost-btn preset-btn"
              onClick={() => void window.tbh.setBoxTrackerBoxes([])}
            >
              {t(language, "boxTrackerClearBtn")}
            </button>
          </div>
          <div className="box-level-chips">
            {state.catalog.map((entry) => (
              <button
                key={entry.boxId}
                type="button"
                className={entry.enabled ? "level-chip active" : "level-chip"}
                title={`${entry.idealStageLabel}${entry.enabled ? t(language, "boxTrackerChipTracking") : t(language, "boxTrackerChipTapToTrack")}`}
                onClick={() => toggleLevel(entry, state.catalog)}
              >
                Lv{entry.level}
              </button>
            ))}
          </div>
          <div className="route-timer-toggle-row">
            <label className="route-timer-toggle-label">
              <input
                type="checkbox"
                checked={state.routeTimerEnabled}
                onChange={(e) => void window.tbh.setRouteTimerEnabled(e.target.checked)}
              />
              <span>{t(language, "boxTrackerEnableRouteTimer")}</span>
            </label>
          </div>
        </div>
      </details>

      {state.routeTimerEnabled && (
        <div className="route-timer-card no-drag">
          <div className="route-timer-top">
            <span className="route-timer-title">{t(language, "boxTrackerRouteTimerTitle")}</span>
            <span
              className={`route-timer-status-pill ${state.routeTimerRemainingSeconds !== null ? "running" : "waiting"}`}
            >
              {state.routeTimerRemainingSeconds !== null
                ? fmtTimer(state.routeTimerRemainingSeconds)
                : t(language, "boxTrackerRouteTimerStatusWaiting")}
            </span>
          </div>
          {state.routeTimerRemainingSeconds !== null && (
            <>
              <div className="progress-bar compact route-bar">
                <div
                  className="progress-fill route-progress-fill"
                  style={{ width: `${state.routeTimerProgress * 100}%` }}
                />
              </div>
              <div className="route-timer-actions">
                <button
                  type="button"
                  className="btn small-btn ghost-btn reset-route-btn"
                  onClick={() => void window.tbh.clearRouteTimer()}
                >
                  {t(language, "boxTrackerRouteTimerReset")}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {state.rows.length === 0 ? (
        <p className="muted small box-tracker-empty no-drag">{t(language, "boxTrackerEmpty")}</p>
      ) : (
        <div className="box-tracker-sections no-drag">
          {cooldownRows.length > 0 && (
            <section className="box-tracker-section">
              <h3 className="box-section-title">{t(language, "boxStatusCooldown")}</h3>
              <ul className="box-tracker-list">
                {cooldownRows.map((row) => (
                  <BoxTimerCard key={row.boxId} row={row} language={language} />
                ))}
              </ul>
            </section>
          )}
          {readyRows.length > 0 && (
            <section className="box-tracker-section">
              <h3 className="box-section-title">{t(language, "boxStatusReady")}</h3>
              <ul className="box-tracker-list">
                {readyRows.map((row) => (
                  <BoxTimerCard key={row.boxId} row={row} language={language} />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {disclaimer && <p className="muted small box-tracker-foot no-drag">{disclaimer}</p>}
    </div>
  );
}
