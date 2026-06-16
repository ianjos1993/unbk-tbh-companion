import { useStats } from "../lib/useStats";
import { useBoxTimers } from "../lib/useBoxTimers";
import { fmtAgo } from "../lib/format";
import { cn } from "../lib/cn";
import { useTbhContext } from "../context/tbhContext";

const IDLE_THRESHOLD = 120;

export function SaveStatusBar() {
  const stats = useStats();
  const boxTimers = useBoxTimers();
  const { language } = useTbhContext();
  const since = stats?.secondsSinceRead ?? null;
  const idle = since !== null && since > IDLE_THRESHOLD;

  let saveText: string;
  if (!stats || !stats.connected) {
    saveText =
      language === "pt-BR" ? "Conectando ao arquivo de save..." : "Connecting to the save file...";
  } else if (since === null) {
    saveText =
      language === "pt-BR"
        ? "Aguardando a primeira leitura do save..."
        : "Waiting for the first save read...";
  } else {
    saveText =
      language === "pt-BR"
        ? `Save gravado ${fmtAgo(since, language)}`
        : `Save written ${fmtAgo(since)}`;
  }

  const showPlayerLog = Boolean(boxTimers?.playerLogPath);
  const playerLogAvailable = boxTimers?.playerLogAvailable ?? false;

  return (
    <div
      className={cn(
        "app-status-bar flex items-center justify-between gap-3 px-4 py-2.5 text-[11px]",
        idle && "app-status-bar-idle",
      )}
      role="status"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          className={cn(
            "size-2 shrink-0 rounded-full bg-accent shadow-[0_0_8px_var(--glow-accent)]",
            idle && "bg-gold shadow-[0_0_8px_rgba(251,191,36,0.35)] status-dot-pulse",
          )}
          aria-hidden
        />
        <span>{saveText}</span>
        {idle ? (
          <span className="text-gold">
            {language === "pt-BR" ? "- o jogo está aberto?" : "- is the game running?"}
          </span>
        ) : null}
      </div>
      {showPlayerLog ? (
        <div
          className={cn(
            "flex shrink-0 items-center gap-2",
            !idle && (playerLogAvailable ? "text-fg" : "text-muted"),
          )}
        >
          <span
            className={cn(
              "size-2 shrink-0 rounded-full transition-colors duration-200",
              playerLogAvailable ? "bg-accent shadow-[0_0_6px_var(--glow-accent)]" : "bg-muted/60",
            )}
            aria-hidden
          />
          <span>
            Player.log{" "}
            {playerLogAvailable
              ? language === "pt-BR"
                ? "monitorando"
                : "watching"
              : language === "pt-BR"
                ? "não encontrado"
                : "not found"}
          </span>
        </div>
      ) : null}
    </div>
  );
}
