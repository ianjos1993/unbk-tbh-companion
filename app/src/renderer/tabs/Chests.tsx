import { useChests } from "../lib/useChests";
import type { BoxSlotStatus, ChestCapacityBreakdown } from "../../../shared/types";
import { Badge } from "../components/ui/Badge";
import { CapacityBar } from "../components/ui/CapacityBar";
import { Accordion } from "../components/ui/Accordion";
import { Card } from "../components/ui/Card";
import { TabHeader } from "../components/ui/TabHeader";
import { TabPage } from "../components/ui/TabPage";
import { ChestsTrackerPanel } from "../components/ChestsTrackerPanel";

function translateRuneName(name: string, language: string): string {
  if (language !== "pt-BR") return name;
  const mappings: Record<string, string> = {
    "Rune of Containment": "Runa de Contenção",
    "Rune of the Vault": "Runa do Cofre",
    "Rune of Infinity": "Runa do Infinito",
  };
  return mappings[name] ?? name;
}

function capacityParts(breakdown: ChestCapacityBreakdown, language: string): string[] {
  const parts = [language === "pt-BR" ? `${breakdown.base} base` : `${breakdown.base} base`];
  if (breakdown.runeBonus > 0) {
    parts.push(
      language === "pt-BR"
        ? `+${breakdown.runeBonus} de ${breakdown.purchasedCapRuneNodes} nó(s) de runa ${translateRuneName(breakdown.runeLabel, language)}`
        : `+${breakdown.runeBonus} from ${breakdown.purchasedCapRuneNodes} ${breakdown.runeLabel} node(s)`,
    );
  }
  return parts;
}

function ChestCategoryCard({
  title,
  slot,
  breakdown,
  fillVariant,
  language,
}: {
  title: string;
  slot: BoxSlotStatus;
  breakdown: ChestCapacityBreakdown;
  fillVariant: "gray" | "blue" | "red";
  language: string;
}) {
  const pct = slot.capacity > 0 ? Math.min(100, (slot.quantity / slot.capacity) * 100) : 0;

  return (
    <Card className="flex h-full flex-col">
      <div className="mb-1 flex items-center gap-2">
        <h2 className="m-0 text-sm">{title}</h2>
        {slot.isFull ? <Badge>{language === "pt-BR" ? "Cheio" : "Full"}</Badge> : null}
      </div>
      <p className="mb-1.5 mt-0 text-lg font-semibold">
        {slot.quantity} / {slot.capacity}
      </p>
      <CapacityBar
        percent={pct}
        variant={fillVariant}
        compact
        role="progressbar"
        aria-valuenow={slot.quantity}
        aria-valuemin={0}
        aria-valuemax={slot.capacity}
      />
      <p className="m-0 mt-1.5 min-h-[1.125rem] text-xs text-muted">
        {!slot.isFull
          ? language === "pt-BR"
            ? `${slot.slotsRemaining} slot(s) restante(s)`
            : `${slot.slotsRemaining} slot(s) left`
          : "\u00a0"}
      </p>
      <Accordion
        variant="card"
        title={language === "pt-BR" ? "Detalhes de capacidade" : "Capacity details"}
        className="mt-auto pt-2"
      >
        <p className="m-0 text-xs text-muted">{capacityParts(breakdown, language).join(", ")}</p>
      </Accordion>
    </Card>
  );
}

import { useTbhContext } from "../context/tbhContext";

export function Chests() {
  const chests = useChests();
  const { language } = useTbhContext();

  if (!chests) {
    return (
      <div className="flex flex-col gap-1.5">
        <h1 className="m-0 text-lg font-semibold">{language === "pt-BR" ? "Baús" : "Chests"}</h1>
        <p className="m-0 text-muted">
          {language === "pt-BR" ? "Aguardando dados do save…" : "Waiting for save data…"}
        </p>
      </div>
    );
  }

  const { common, stageBoss, actBoss, totalHeld } = chests;

  return (
    <TabPage>
      <TabHeader
        title={language === "pt-BR" ? "Baús" : "Chests"}
        intro={
          language === "pt-BR"
            ? `${totalHeld.toLocaleString("pt-BR")} slots de baús fechados no seu save.`
            : `${totalHeld.toLocaleString("en-US")} unopened chest slots from your save.`
        }
      />

      <section aria-labelledby="chest-slots-heading" className="flex flex-col gap-2">
        <h2 id="chest-slots-heading" className="m-0 text-sm font-semibold">
          {language === "pt-BR" ? "Slots de baús" : "Chest slots"}
        </h2>
        <div className="grid grid-cols-3 items-stretch gap-2.5 max-[720px]:grid-cols-1">
          <ChestCategoryCard
            title={language === "pt-BR" ? "Comum" : "Common"}
            slot={common}
            breakdown={chests.capacity.common}
            fillVariant="gray"
            language={language}
          />
          <ChestCategoryCard
            title={language === "pt-BR" ? "Chefe de fase" : "Stage boss"}
            slot={stageBoss}
            breakdown={chests.capacity.stageBoss}
            fillVariant="blue"
            language={language}
          />
          <ChestCategoryCard
            title={language === "pt-BR" ? "Chefe de ato" : "Act boss"}
            slot={actBoss}
            breakdown={chests.capacity.actBoss}
            fillVariant="red"
            language={language}
          />
        </div>
      </section>

      <ChestsTrackerPanel />
    </TabPage>
  );
}
