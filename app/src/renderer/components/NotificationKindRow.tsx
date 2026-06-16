import { useState } from "react";
import { useTbhContext } from "../context/tbhContext";
import type {
  NotificationKindId,
  NotificationKindPreference,
  NotificationPrefs,
  NotificationSoundId,
} from "../../../shared/notificationCatalog";
import {
  NOTIFICATION_KIND_ENTRIES,
  NOTIFICATION_SOUND_ENTRIES,
} from "../../../shared/notificationCatalog";
import { reportIpcError } from "../lib/reportError";
import { Button } from "./ui/Button";
import { Field } from "./ui/Field";
import { Select } from "./ui/Select";

const SOUND_OPTIONS: { value: NotificationSoundId; label: string }[] = [
  ...NOTIFICATION_SOUND_ENTRIES.map((s) => ({ value: s.id, label: s.label })),
  { value: "none", label: "None (silent)" },
];

function translateKind(id: string, language: string, fallbackLabel: string, fallbackDesc: string) {
  if (language === "pt-BR") {
    if (id === "chestDrop") {
      return {
        label: "Drop de baú",
        description: "Quando um chefe de fase rastreado dropa um baú (Player.log ou botão Dropei).",
      };
    }
    if (id === "chestReady") {
      return {
        label: "Baú pronto",
        description: "Quando o tempo de recarga de um baú rastreado termina.",
      };
    }
    if (id === "heroLevelUp") {
      return {
        label: "Herói subiu de nível",
        description: "Quando um herói sobe de nível no arquivo de save.",
      };
    }
  }
  return { label: fallbackLabel, description: fallbackDesc };
}

function translateSound(id: string, language: string, fallbackLabel: string) {
  if (language === "pt-BR") {
    const mappings: Record<string, string> = {
      "soft-chime": "Chime suave",
      "double-tap": "Toque duplo",
      "wood-tick": "Tick de madeira",
      "whisper-ping": "Ping sussurro",
      "bright-pop": "Pop brilhante",
      "clear-bell": "Sino límpido",
      "soft-ding": "Ding suave",
      "quick-rise": "Subida rápida",
      "game-blip": "Game blip (Jogo)",
      "arcade-tone": "Tom de arcade",
      "crystal-chime": "Chime de cristal",
      "happy-ping": "Ping feliz",
      "magic-spark": "Faísca mágica",
      "level-triumph": "Triunfo de nível",
      "treasure-fanfare": "Fanfarra de tesouro",
      "gentle-alert": "Alerta suave",
      none: "Nenhum (silencioso)",
    };
    return mappings[id] ?? fallbackLabel;
  }
  return fallbackLabel;
}

export function NotificationKindRow({
  kindId,
  pref,
  disabled,
  saveBusy,
  onChange,
}: {
  kindId: NotificationKindId;
  pref: NotificationKindPreference;
  disabled: boolean;
  saveBusy: boolean;
  onChange: (next: NotificationKindPreference) => void;
}) {
  const { language } = useTbhContext();
  const kind = NOTIFICATION_KIND_ENTRIES.find((k) => k.id === kindId)!;
  const [previewBusy, setPreviewBusy] = useState(false);

  const localized = translateKind(kindId, language, kind.label, kind.description);

  async function onPreview() {
    if (typeof window.tbh?.previewNotificationSound !== "function") return;
    setPreviewBusy(true);
    try {
      await window.tbh.previewNotificationSound(pref.sound);
    } catch (err) {
      reportIpcError(err);
    } finally {
      setPreviewBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-card/40 p-3">
      <div>
        <p className="m-0 text-[13px] font-semibold text-fg">{localized.label}</p>
        <p className="m-0 mt-0.5 text-xs text-muted">{localized.description}</p>
      </div>
      <Field label={language === "pt-BR" ? "Ativado" : "Enabled"} checkbox>
        <input
          type="checkbox"
          checked={pref.enabled}
          disabled={disabled || saveBusy}
          onChange={(e) => onChange({ ...pref, enabled: e.target.checked })}
        />
      </Field>
      <Field label={language === "pt-BR" ? "Som" : "Sound"}>
        <Select
          value={pref.sound}
          disabled={disabled || !pref.enabled || saveBusy}
          onChange={(e) => onChange({ ...pref, sound: e.target.value as NotificationSoundId })}
        >
          {SOUND_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {translateSound(opt.value, language, opt.label)}
            </option>
          ))}
        </Select>
      </Field>
      <Button
        disabled={disabled || !pref.enabled || pref.sound === "none" || previewBusy || saveBusy}
        onClick={() => void onPreview()}
      >
        {previewBusy
          ? language === "pt-BR"
            ? "Tocando…"
            : "Playing…"
          : language === "pt-BR"
            ? "Testar som"
            : "Preview sound"}
      </Button>
    </div>
  );
}

export function NotificationSoundAccordion({
  prefs,
  disabled,
  saveBusy,
  onKindChange,
}: {
  prefs: NotificationPrefs;
  disabled: boolean;
  saveBusy: boolean;
  onKindChange: (kindId: NotificationKindId, next: NotificationKindPreference) => void;
}) {
  return (
    <>
      {NOTIFICATION_KIND_ENTRIES.map((kind) => (
        <NotificationKindRow
          key={kind.id}
          kindId={kind.id}
          pref={prefs[kind.id]}
          disabled={disabled}
          saveBusy={saveBusy}
          onChange={(next) => onKindChange(kind.id, next)}
        />
      ))}
    </>
  );
}
