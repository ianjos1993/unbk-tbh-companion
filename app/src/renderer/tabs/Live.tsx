import { useStats } from "../lib/useStats";
import { fmtCompact, fmtDuration, fmtXpUpdated, fmtClock } from "../lib/format";
import { stageName } from "../../core/stages";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { DataList, DataListRow } from "../components/ui/DataList";
import { PanelSection } from "../components/ui/PanelSection";
import { StatCard } from "../components/ui/StatCard";
import { TabHeader } from "../components/ui/TabHeader";
import { TabPage } from "../components/ui/TabPage";
import { cn } from "../lib/cn";
import { useTbhContext } from "../context/tbhContext";
import { heroName } from "../../core/heroes";

const IDLE_THRESHOLD = 120;

export function Live() {
  const stats = useStats();
  const { language } = useTbhContext();

  const RATE_TIP =
    language === "pt-BR"
      ? "XP/hora é atualizado apenas quando o jogo grava novos dados de XP no save (geralmente até 3 minutos de intervalo, às vezes mais). O valor permanece estável entre gravações."
      : "XP/hour updates only when the game writes new XP to the save (often up to 3 minutes apart, sometimes longer). It holds steady between writes instead of decaying.";

  const GOLD_TIP =
    language === "pt-BR"
      ? "Ouro ganho por hora. Conta apenas o ouro recebido; gastos (melhorias, Cubo, runas) são ignorados, garantindo precisão ao farmar."
      : "Gold earned per hour. Counts gold gained only; spending (upgrades, Cube, runes) is ignored, so it's accurate while farming.";

  if (!stats) {
    return (
      <div className="flex flex-col gap-1.5">
        <h1 className="app-page-title m-0">{language === "pt-BR" ? "Tempo Real" : "Live stats"}</h1>
        <p className="m-0 text-muted">
          {language === "pt-BR"
            ? "Conectando ao arquivo de save..."
            : "Connecting to the save file..."}
        </p>
      </div>
    );
  }

  const idle = stats.secondsSinceGain !== null && stats.secondsSinceGain > IDLE_THRESHOLD;
  const showStatus = stats.status !== "Tracking";

  return (
    <TabPage>
      <TabHeader
        title={language === "pt-BR" ? "Tempo Real" : "Live stats"}
        intro={
          language === "pt-BR"
            ? "Lê seu save em um intervalo de tempo. As taxas de XP e ouro são atualizadas quando o jogo grava novos dados — geralmente até três minutos de intervalo, às vezes mais."
            : "Reads your save on a timer. XP and gold rates update when the game writes new progress—often up to three minutes apart, sometimes longer."
        }
      />

      <Card className="app-hero-card relative grid grid-cols-[auto_1fr_auto] items-center gap-x-[18px] gap-y-3.5 overflow-hidden max-[560px]:grid-cols-[1fr_auto] max-[560px]:grid-rows-[auto_auto]">
        <div
          className="pointer-events-none absolute inset-0 bg-[var(--gradient-surface)]"
          aria-hidden
        />
        <div
          className="relative flex cursor-help items-baseline gap-2 max-[560px]:col-span-full"
          title={RATE_TIP}
        >
          <span className="font-mono text-[42px] font-bold leading-none text-accent drop-shadow-[0_0_24px_var(--glow-accent)]">
            {fmtCompact(stats.rollingRate)}
          </span>
          <span className="text-[13px] tracking-wide text-muted">
            {language === "pt-BR" ? "XP / hora" : "XP / hr"}
          </span>
        </div>

        <div className="relative flex min-w-0 flex-col gap-1">
          <div
            className="cursor-help text-[15px] font-semibold leading-tight text-gold"
            title={GOLD_TIP}
          >
            {fmtCompact(stats.goldRate)} {language === "pt-BR" ? "ouro / hora" : "gold / hr"}
          </div>
          <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-muted">
            <span>
              {language === "pt-BR" ? "Mapa" : "Map"}{" "}
              <b className="font-semibold text-fg">{stageName(stats.stageKey, stats.stageWave)}</b>
            </span>
            <span
              title={
                stats.secondsSinceGain === null
                  ? language === "pt-BR"
                    ? "Conectado e lendo seu save. As taxas são atualizadas quando o jogo grava."
                    : "Connected and reading your save. Rates update when the game writes progress."
                  : language === "pt-BR"
                    ? "Quando o XP mudou pela última vez no seu save"
                    : "When XP last changed in your save"
              }
            >
              <b className="font-semibold text-fg">
                {fmtXpUpdated(stats.secondsSinceGain, language)}
              </b>
            </span>
          </div>
        </div>

        <Button
          size="sm"
          className="relative self-center"
          title={language === "pt-BR" ? "Reiniciar estatísticas da sessão" : "Reset session stats"}
          onClick={() => window.tbh.reset()}
        >
          {"↺"} {language === "pt-BR" ? "Reiniciar" : "Reset"}
        </Button>
      </Card>

      <section className="grid grid-cols-4 gap-2.5">
        <StatCard
          label={language === "pt-BR" ? "XP da Sessão" : "Session XP"}
          value={fmtCompact(stats.cumulativeGained)}
        />
        <StatCard
          label={language === "pt-BR" ? "Ouro da Sessão" : "Session gold"}
          value={fmtCompact(stats.goldGained)}
        />
        <StatCard
          label={language === "pt-BR" ? "Decorrido" : "Elapsed"}
          value={fmtDuration(stats.elapsed)}
        />
        <StatCard
          label={language === "pt-BR" ? "XP/hora da Sessão" : "Session XP/hr"}
          value={fmtCompact(stats.sessionRate)}
        />
      </section>

      <PanelSection title={language === "pt-BR" ? "Heróis" : "Heroes"}>
        {stats.heroes.length === 0 ? (
          <p className="m-0 text-muted">
            {language === "pt-BR" ? "Nenhum herói ativo ainda." : "No active heroes yet."}
          </p>
        ) : (
          <DataList>
            {stats.heroes.map((h, i) => (
              <DataListRow
                key={h.key}
                index={i}
                className="grid grid-cols-[1fr_auto_auto] items-center gap-3"
              >
                <span className="font-semibold">{heroName(h.key, language)}</span>
                <span className="text-muted">
                  {language === "pt-BR" ? "Nv" : "Lv"} {h.level}
                </span>
                <span className="tabular-nums text-accent">
                  {fmtCompact(h.rate)}/{language === "pt-BR" ? "hora" : "hr"}
                </span>
              </DataListRow>
            ))}
          </DataList>
        )}
      </PanelSection>

      <PanelSection
        title={
          <>
            {language === "pt-BR" ? "Histórico" : "History"}{" "}
            <span className="normal-case tracking-normal text-muted">
              {language === "pt-BR" ? "- mudanças de XP" : "- XP changes"}
            </span>
          </>
        }
      >
        {stats.history.length === 0 ? (
          <p className="m-0 text-muted">
            {language === "pt-BR"
              ? "Nenhuma mudança de XP registrada ainda."
              : "No XP changes recorded yet."}
          </p>
        ) : (
          <DataList scrollable className="max-h-[220px]">
            {stats.history.map((e, i) => (
              <DataListRow
                key={`${e.wallTime}-${i}`}
                index={i}
                className="grid grid-cols-[auto_auto_auto_1fr] items-center gap-3 tabular-nums"
              >
                <span className="text-muted">{fmtClock(e.wallTime)}</span>
                <span className="text-accent">+{fmtCompact(e.delta)}</span>
                <span>
                  {fmtCompact(e.rate)}/{language === "pt-BR" ? "hora" : "hr"}
                </span>
                <span className="text-right text-muted">{stageName(e.stageKey, e.stageWave)}</span>
              </DataListRow>
            ))}
          </DataList>
        )}
      </PanelSection>

      {showStatus && (
        <footer
          className={cn("border-t border-border pt-1 text-xs text-muted", idle && "text-gold")}
        >
          {stats.status === "Tracking"
            ? language === "pt-BR"
              ? "Rastreando"
              : "Tracking"
            : stats.status === "Waiting for first XP change..."
              ? language === "pt-BR"
                ? "Aguardando primeira mudança de XP..."
                : stats.status
              : stats.status.startsWith("No XP gained")
                ? language === "pt-BR"
                  ? stats.status.replace(
                      /No XP gained for (\d+)s - is the game running\?/,
                      "Nenhum XP ganho por $1s - o jogo está aberto?",
                    )
                  : stats.status
                : stats.status}
        </footer>
      )}
    </TabPage>
  );
}
