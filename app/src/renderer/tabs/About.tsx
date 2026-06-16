import { useState } from "react";
import type { UpdateStatus } from "../../../shared/types";
import { useUpdate } from "../lib/useUpdate";
import { reportIpcError } from "../lib/reportError";
import { Button } from "../components/ui/Button";
import { ProgressBar } from "../components/ui/ProgressBar";
import { Section } from "../components/ui/Section";
import { TabHeader } from "../components/ui/TabHeader";
import { TabPage } from "../components/ui/TabPage";
import { useTbhContext } from "../context/tbhContext";

const GITHUB_REPO = "https://github.com/ianjos1993/unbk-tbh-companion";
const GITHUB_RELEASES = `${GITHUB_REPO}/releases`;

function githubReleaseUrl(version: string): string {
  const tag = version.startsWith("v") ? version : `v${version}`;
  return `${GITHUB_RELEASES}/tag/${tag}`;
}

function releaseNotesUrl(currentVersion: string | undefined): string {
  if (!currentVersion || currentVersion === "…") return GITHUB_RELEASES;
  const base = currentVersion.replace(/-dev$/, "");
  return githubReleaseUrl(base);
}

function fmtBytes(bytes: number | undefined): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function statusMessage(status: UpdateStatus, lang: string): string | null {
  switch (status.phase) {
    case "disabled":
      return lang === "pt-BR"
        ? "Atualizações não estão disponíveis nesta versão do build."
        : "Updates aren't available in this build.";
    case "checking":
      return lang === "pt-BR"
        ? "Verificando uma versão mais recente…"
        : "Checking for a newer release…";
    case "not-available":
      return lang === "pt-BR"
        ? "Você está na versão mais recente."
        : "You're on the latest release.";
    case "available":
      return status.availableVersion
        ? lang === "pt-BR"
          ? `Versão ${status.availableVersion} disponível.`
          : `Version ${status.availableVersion} is available.`
        : lang === "pt-BR"
          ? "Uma versão mais recente está disponível."
          : "A newer version is available.";
    case "downloading":
      return lang === "pt-BR" ? "Baixando atualização…" : "Downloading update…";
    case "ready":
      return status.availableVersion
        ? lang === "pt-BR"
          ? `Versão ${status.availableVersion} pronta para instalar.`
          : `Version ${status.availableVersion} is ready to install.`
        : lang === "pt-BR"
          ? "Atualização baixada e pronta para instalar."
          : "Update downloaded and ready to install.";
    case "error":
      return (
        status.error ??
        (lang === "pt-BR" ? "Falha ao verificar atualizações." : "Update check failed.")
      );
    default:
      return null;
  }
}

const externalLinkClass =
  "text-muted no-underline hover:text-accent hover:underline focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function About() {
  const { language } = useTbhContext();
  const status = useUpdate();
  const [busy, setBusy] = useState(false);

  async function onCheck() {
    setBusy(true);
    try {
      await window.tbh.checkForUpdates();
    } catch (err) {
      reportIpcError(err);
    } finally {
      setBusy(false);
    }
  }

  async function onDownload() {
    setBusy(true);
    try {
      await window.tbh.downloadUpdate();
    } catch (err) {
      reportIpcError(err);
    } finally {
      setBusy(false);
    }
  }

  function onInstall() {
    void window.tbh.quitAndInstall().catch(reportIpcError);
  }

  const phase = status?.phase ?? "idle";
  const isDisabled = phase === "disabled";
  const isChecking = phase === "checking" || busy;
  const canCheck = !isDisabled && !isChecking && phase !== "downloading" && phase !== "ready";
  const canDownload = phase === "available" && !busy;
  const canInstall = phase === "ready";
  const percent = status?.percent !== undefined ? Math.min(100, Math.round(status.percent)) : 0;
  const message = status ? statusMessage(status, language) : null;
  const showReleaseLink = status?.availableVersion && (phase === "available" || phase === "ready");

  return (
    <TabPage>
      <TabHeader
        title={language === "pt-BR" ? "Sobre" : "About"}
        intro={
          language === "pt-BR"
            ? "UnBK - TBH Companion é uma ferramenta de fã não oficial para Task Bar Hero. Ele lê apenas o seu save local — nunca modifica seu save nem se conecta aos servidores do jogo."
            : "UnBK - TBH Companion is an unofficial fan tool for Task Bar Hero. It reads your local save only — it never changes your save or connects to game servers."
        }
      />

      <div className="flex flex-col gap-3.5">
        <Section title={language === "pt-BR" ? "Versão" : "Version"}>
          <p className="m-0">
            <strong>v{status?.currentVersion ?? "…"}</strong>
          </p>
          <p className="m-0 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
            <a
              href={GITHUB_REPO}
              className={externalLinkClass}
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
            <span className="text-muted opacity-55" aria-hidden>
              ·
            </span>
            <a
              href={releaseNotesUrl(status?.currentVersion)}
              className={externalLinkClass}
              target="_blank"
              rel="noopener noreferrer"
            >
              {language === "pt-BR" ? "Notas de versão" : "Release notes"}
            </a>
          </p>
          <p className="m-0 max-w-2xl text-xs text-muted">
            {language === "pt-BR"
              ? "Não afiliado à Tesseract Studio. Ferramenta de fã para estatísticas pessoais e avaliação de inventário."
              : "Not affiliated with Tesseract Studio. Fan-made companion for personal stats and inventory valuation."}
          </p>
        </Section>

        {!isDisabled && (
          <Section title={language === "pt-BR" ? "Atualizações" : "Updates"} className="max-w-md">
            {message && (
              <p className={`m-0 ${phase === "error" ? "text-accent" : "text-muted"}`}>{message}</p>
            )}

            {phase === "downloading" && (
              <ProgressBar
                percent={percent}
                label={
                  <span className="text-xs text-muted">
                    {percent}%
                    {status?.transferred && status?.total
                      ? ` — ${fmtBytes(status.transferred)} / ${fmtBytes(status.total)}`
                      : ""}
                  </span>
                }
              />
            )}

            {showReleaseLink && (
              <p className="m-0 text-xs">
                <a
                  href={githubReleaseUrl(status.availableVersion!)}
                  className={externalLinkClass}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  v{status.availableVersion} {language === "pt-BR" ? "no GitHub" : "on GitHub"}
                </a>
              </p>
            )}

            <div className="mt-1 flex flex-wrap gap-2">
              {canCheck && (
                <Button variant="primary" disabled={isChecking} onClick={() => void onCheck()}>
                  {isChecking
                    ? language === "pt-BR"
                      ? "Verificando…"
                      : "Checking…"
                    : language === "pt-BR"
                      ? "Verificar atualizações"
                      : "Check for updates"}
                </Button>
              )}
              {canDownload && (
                <Button variant="primary" onClick={() => void onDownload()}>
                  {language === "pt-BR" ? "Baixar atualização" : "Download update"}
                </Button>
              )}
              {canInstall && (
                <Button variant="primary" onClick={onInstall}>
                  {language === "pt-BR" ? "Reiniciar para instalar" : "Restart to install"}
                </Button>
              )}
            </div>

            {canInstall && (
              <p className="m-0 text-xs text-muted">
                {language === "pt-BR"
                  ? "Reiniciar fecha a janela principal, o Mini overlay e o rastreador de baús, depois instala sobre sua pasta atual. O Windows pode exibir um aviso de aplicativo não assinado — escolha Mais informações e depois Executar mesmo assim (igual à primeira instalação)."
                  : "Restart closes the main window, Mini overlay, and stage boss chest tracker, then installs over your existing folder. Windows may show an unsigned-app warning — choose More info, then Run anyway (same as the first install)."}
              </p>
            )}

            {phase === "idle" && (
              <p className="m-0 text-xs text-muted">
                {language === "pt-BR"
                  ? "Verifique se há uma versão mais recente no GitHub."
                  : "Check for updates to see if a newer version is on GitHub."}
              </p>
            )}
          </Section>
        )}
      </div>
    </TabPage>
  );
}
