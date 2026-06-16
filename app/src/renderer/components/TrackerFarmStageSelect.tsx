import type { BoxTimerCatalogEntry } from "../../../shared/types";
import { LinkButton } from "./ui/LinkButton";
import { SelectField } from "./ui/SelectField";
import { cn } from "../lib/cn";
import { useTbhContext } from "../context/tbhContext";
import { translateStageName } from "../../core/stages";

export function TrackerFarmStageSelect({ entry }: { entry: BoxTimerCatalogEntry }) {
  const { language } = useTbhContext();

  return (
    <div className="rounded-md border border-ideal/25 bg-ideal/10 px-2.5 py-2">
      <SelectField
        label={language === "pt-BR" ? "Farmar em" : "Farm at"}
        variant="ideal"
        value={entry.idealStageKey}
        options={entry.farmStageOptions.map((option) => {
          let label = option.label;
          if (language === "pt-BR") {
            const hasRec = label.includes(" (recommended)");
            const baseLabel = label.replace(" (recommended)", "");
            const translatedLabel = translateStageName(baseLabel, language);
            label = translatedLabel + (hasRec ? " (recomendado)" : "");
          }
          return {
            value: option.stageKey,
            label,
          };
        })}
        onValueChange={(stageKey) => {
          const key = Number(stageKey);
          if (!Number.isFinite(key) || key <= 0) return;
          if (key === entry.defaultIdealStageKey) {
            void window.tbh.clearBoxTrackerFarmStage(entry.boxId);
            return;
          }
          void window.tbh.setBoxTrackerFarmStage(entry.boxId, key);
        }}
        footer={
          <LinkButton
            className={cn(!entry.idealStageIsCustom && "pointer-events-none invisible")}
            onClick={() => void window.tbh.clearBoxTrackerFarmStage(entry.boxId)}
          >
            {language === "pt-BR"
              ? `Restaurar para ${translateStageName(entry.defaultIdealStageLabel, language)}`
              : `Reset farm to ${entry.defaultIdealStageLabel}`}
          </LinkButton>
        }
      />
    </div>
  );
}
