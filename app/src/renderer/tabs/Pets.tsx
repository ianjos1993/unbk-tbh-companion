import { aggregatePassiveBonuses } from "../../core/pets/bonuses";
import type { PetBestStage, PetRow } from "../../../shared/types";
import { Badge } from "../components/ui/Badge";
import { CapacityBar } from "../components/ui/CapacityBar";
import { Accordion } from "../components/ui/Accordion";
import { Card } from "../components/ui/Card";
import { Section } from "../components/ui/Section";
import { TabHeader } from "../components/ui/TabHeader";
import { TabPage } from "../components/ui/TabPage";
import { usePets } from "../lib/usePets";
import { useTbhContext } from "../context/tbhContext";
import { t } from "../../core/i18n";
import { translateStageName } from "../../core/stages";

function formatKillsPerClear(value: number, language: string): string {
  return value.toLocaleString(language === "pt-BR" ? "pt-BR" : "en-US", {
    maximumFractionDigits: 1,
  });
}

function translatePetName(name: string, language: string): string {
  if (language !== "pt-BR") return name;
  const mappings: Record<string, string> = {
    Bat: "Morcego",
    Watcher: "Observador",
    "Burning Skeleton": "Esqueleto Ardente",
    "Blue Golem": "Golem Azul",
    "Dark Spirit": "Espírito Sombrio",
    Sword: "Espada",
    Butterfly: "Borboleta",
    Dragon: "Dragão",
  };
  return mappings[name] ?? name;
}

function translateMapName(name: string, language: string): string {
  if (language !== "pt-BR") return name;
  const mappings: Record<string, string> = {
    Wasteland: "Terra Devastada",
    "City Outskirts": "Arredores da Cidade",
    Cemetery: "Cemitério",
    "Cursed Land": "Terra Amaldiçoada",
    "Desert Underground Cave": "Caverna Subterrânea do Deserto",
    "Bug Nest": "Ninho de Insetos",
    "Scorching Dunes": "Dunas Escaldantes",
    "Sacred Tomb": "Tumba Sagrada",
    "Pharaoh's Crypt": "Cripta do Faraó",
    "Burning Ravine": "Ravina Ardente",
    "Frozen Glacier Cavern": "Caverna da Geleira Congelada",
    "Hell Gate": "Portal do Inferno",
    "Citadel of Ruin": "Cidadela da Ruína",
    "Core of the Abyss": "Núcleo do Abismo",
  };
  return mappings[name] ?? name;
}

function translateBonus(bonus: string, language: string): string {
  if (language !== "pt-BR") return bonus;
  const match = bonus.match(/^(\+\d+%\s+)(.+)$/);
  if (!match) return bonus;
  const prefix = match[1];
  const label = match[2];
  const mappings: Record<string, string> = {
    "common chest drop": "drop de baú comum",
    "EXP gain": "ganho de EXP",
    "gold per kill": "ouro por morte",
    "stage boss chest drop": "drop de chefe de fase",
  };
  return prefix + (mappings[label] ?? label);
}

function translateRunsMessage(msg: string | undefined, language: string): string | undefined {
  if (!msg || language !== "pt-BR") return msg;
  if (msg === "Unlocked") return "Desbloqueado";
  const match = msg.match(/^~(\d+[\d,.]*)\s+more runs on this stage to unlock$/);
  if (match) {
    return `~${match[1]} rodadas nesta fase para desbloquear`;
  }
  return msg;
}

function BestStageBlock({ stage }: { stage: PetBestStage }) {
  const { language } = useTbhContext();
  const difficultyLabel = translateStageName(stage.difficultyLabel, language);
  const locationName = translateMapName(stage.locationName, language);
  const expectedKills = formatKillsPerClear(stage.expectedKillsPerClear, language);
  const runsMsg = translateRunsMessage(stage.runsMessage, language);

  return (
    <li className="border-t border-border pt-2 first:border-t-0 first:pt-0">
      <p className="m-0 text-xs text-fg">
        {difficultyLabel} · {locationName} · {stage.spawnPercent}% spawn
      </p>
      <p className="m-0 mt-0.5 text-xs text-muted">
        ~{expectedKills} {language === "pt-BR" ? "kills/limpeza" : "kills/clear"}
        {runsMsg ? <> · {runsMsg}</> : null}
      </p>
    </li>
  );
}

function PetCard({ pet }: { pet: PetRow }) {
  const { language } = useTbhContext();
  const showProgress =
    pet.unlockKind === "kills" && pet.killTarget != null && pet.killCount != null;
  const showKillsRemaining =
    showProgress && !pet.unlocked && pet.killsRemaining != null && pet.killsRemaining > 0;

  return (
    <Card className="flex h-full flex-col">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="m-0 text-sm">{translatePetName(pet.name, language)}</h2>
          {pet.equipped ? <Badge>{language === "pt-BR" ? "Equipado" : "Equipped"}</Badge> : null}
          {pet.unlocked ? (
            <Badge variant="success">{language === "pt-BR" ? "Desbloqueado" : "Unlocked"}</Badge>
          ) : null}
          {!pet.unlocked && pet.unlockKind === "dlc" ? <Badge>DLC</Badge> : null}
          {!pet.unlocked && pet.unlockKind === "kills" ? (
            <Badge>{language === "pt-BR" ? "Em progresso" : "In progress"}</Badge>
          ) : null}
        </div>

        <p className="m-0 min-h-[2.5rem] text-xs leading-relaxed text-muted">
          {pet.bonuses.map((b) => translateBonus(b, language)).join(" · ")}
        </p>

        {showProgress ? (
          <div>
            <p className="m-0 text-sm font-semibold">
              {pet.killCount!.toLocaleString(language === "pt-BR" ? "pt-BR" : "en-US")} /{" "}
              {pet.killTarget!.toLocaleString(language === "pt-BR" ? "pt-BR" : "en-US")} kills
            </p>
            <CapacityBar
              className="mt-1.5"
              percent={pet.progressPct ?? 0}
              variant={pet.unlocked ? "gray" : "blue"}
              compact
              role="progressbar"
              aria-valuenow={pet.killCount}
              aria-valuemin={0}
              aria-valuemax={pet.killTarget}
            />
            <p className="m-0 mt-1.5 min-h-[1.125rem] text-xs text-muted">
              {showKillsRemaining
                ? language === "pt-BR"
                  ? `${pet.killsRemaining!.toLocaleString("pt-BR")} kills restantes`
                  : `${pet.killsRemaining!.toLocaleString("en-US")} kills remaining`
                : "\u00a0"}
            </p>
          </div>
        ) : null}

        {!pet.unlocked && pet.unlockKind === "dlc" ? (
          <p className="m-0 text-xs text-muted">
            {t(language, "petsUnlockDlc", { dlc: pet.dlcLabel ?? "Supporter Pack" })}
          </p>
        ) : null}
      </div>

      {pet.bestStages?.length || pet.appearsOnStages?.length ? (
        <div className="mt-auto flex flex-col gap-2 pt-2">
          {pet.bestStages && pet.bestStages.length > 0 ? (
            <Accordion variant="card" title={t(language, "petsBestStages")}>
              <ul className="m-0 list-none space-y-2 p-0">
                {pet.bestStages.map((stage) => (
                  <BestStageBlock key={stage.stageKey} stage={stage} />
                ))}
              </ul>
            </Accordion>
          ) : null}

          {pet.appearsOnStages && pet.appearsOnStages.length > 0 ? (
            <Accordion variant="card" title={t(language, "petsWhereToFind")}>
              <ul className="m-0 list-none space-y-0.5 p-0 text-xs text-muted">
                {pet.appearsOnStages.map((stage) => (
                  <li key={`${stage.act}-${stage.stage}`}>
                    {stage.act}-{stage.stage} {translateMapName(stage.name, language)}
                  </li>
                ))}
              </ul>
            </Accordion>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

function PetGrid({ pets }: { pets: PetRow[] }) {
  return (
    <div className="grid grid-cols-2 items-stretch gap-2.5 max-[720px]:grid-cols-1">
      {pets.map((pet) => (
        <PetCard key={pet.petKey} pet={pet} />
      ))}
    </div>
  );
}

export function Pets() {
  const { language } = useTbhContext();
  const pets = usePets();

  if (!pets) {
    return (
      <div className="flex flex-col gap-1.5">
        <h1 className="m-0 text-lg font-semibold">{t(language, "petsTitle")}</h1>
        <p className="m-0 text-muted">{t(language, "petsWaitingSave")}</p>
      </div>
    );
  }

  const unlockedCount = pets.pets.filter((p) => p.unlocked).length;
  const farmablePets = pets.pets.filter((p) => p.unlockKind === "kills");
  const dlcPets = pets.pets.filter((p) => p.unlockKind === "dlc");
  const farmableUnlocked = farmablePets.filter((p) => p.unlocked).length;
  const dlcUnlocked = dlcPets.filter((p) => p.unlocked).length;
  const passiveBonuses = aggregatePassiveBonuses(pets.pets);

  return (
    <TabPage>
      <TabHeader
        title={t(language, "petsTitle")}
        intro={t(language, "petsIntro", { unlocked: unlockedCount, total: pets.pets.length })}
      />

      <Section title={t(language, "petsCurrentPassive")} className="max-w-md">
        {passiveBonuses.length > 0 ? (
          <Card className="w-fit min-w-48">
            <ul className="m-0 list-none space-y-1 p-0 text-sm font-medium text-fg">
              {passiveBonuses.map((bonus) => (
                <li key={bonus}>{translateBonus(bonus, language)}</li>
              ))}
            </ul>
          </Card>
        ) : (
          <p className="m-0 text-xs text-muted">{t(language, "petsNoPassives")}</p>
        )}
      </Section>

      <Section title={t(language, "petsUnlockFarming")}>
        <p className="m-0 text-xs text-muted mb-3">
          {t(language, "petsFarmingSubtitle", {
            unlocked: farmableUnlocked,
            total: farmablePets.length,
            kills: pets.unlockKillCount.toLocaleString(language === "pt-BR" ? "pt-BR" : "en-US"),
          })}
        </p>
        <PetGrid pets={farmablePets} />
      </Section>

      <Section title={pets.dlcLabel || "Supporter Pack"}>
        <p className="m-0 text-xs text-muted mb-3">
          {t(language, "petsDlcSubtitle", {
            unlocked: dlcUnlocked,
            total: dlcPets.length,
          })}
        </p>
        <PetGrid pets={dlcPets} />
      </Section>
    </TabPage>
  );
}
