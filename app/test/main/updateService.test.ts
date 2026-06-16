import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockIsPackaged = vi.hoisted(() => ({ value: false }));

vi.mock("electron", () => ({
  app: {
    get isPackaged() {
      return mockIsPackaged.value;
    },
  },
}));

const autoUpdaterMock = vi.hoisted(() => ({
  autoDownload: false,
  autoInstallOnAppQuit: false,
  logger: null as unknown,
  on: vi.fn(),
  checkForUpdates: vi.fn(),
  downloadUpdate: vi.fn(),
  quitAndInstall: vi.fn(),
}));

vi.mock("electron-updater", () => ({
  autoUpdater: autoUpdaterMock,
}));

vi.mock("../../src/main/log", () => ({
  createLogger: () => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  }),
}));

vi.mock("../../src/main/tray/trayService", () => ({
  setAppQuitting: vi.fn(),
}));

vi.mock("../../src/main/services/broadcast", () => ({
  broadcast: vi.fn(),
}));

import { UpdateService } from "../../src/main/services/UpdateService";

describe("UpdateService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsPackaged.value = false;
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reports disabled status in development", () => {
    const service = new UpdateService();
    service.start();

    expect(service.getStatus().phase).toBe("disabled");
    expect(service.getStatus().currentVersion.endsWith("-dev")).toBe(true);
    expect(autoUpdaterMock.on).not.toHaveBeenCalled();
    expect(autoUpdaterMock.checkForUpdates).not.toHaveBeenCalled();
    service.stop();
  });

  it("does not call autoUpdater when checking in development", async () => {
    const service = new UpdateService();
    service.start();

    const status = await service.checkForUpdates();
    expect(status.phase).toBe("disabled");
    expect(autoUpdaterMock.checkForUpdates).not.toHaveBeenCalled();
    service.stop();
  });

  it("wires autoUpdater when packaged", () => {
    mockIsPackaged.value = true;
    const service = new UpdateService();
    service.start();

    expect(service.getStatus().phase).toBe("idle");
    expect(service.getStatus().currentVersion.endsWith("-dev")).toBe(false);
    expect(autoUpdaterMock.autoDownload).toBe(false);
    expect(autoUpdaterMock.on).toHaveBeenCalled();
    service.stop();
  });

  it("schedules initial background check after 30s when packaged", () => {
    mockIsPackaged.value = true;
    const service = new UpdateService();
    service.start();

    expect(autoUpdaterMock.checkForUpdates).not.toHaveBeenCalled();

    // Fast-forward time by 30 seconds (initial delay)
    vi.advanceTimersByTime(30000);
    expect(autoUpdaterMock.checkForUpdates).toHaveBeenCalledTimes(1);
    service.stop();
  });

  it("reschedules updates periodically every 4 hours", async () => {
    mockIsPackaged.value = true;
    const service = new UpdateService();
    service.start();

    // Fast-forward initial 30s
    await vi.advanceTimersByTimeAsync(30000);
    expect(autoUpdaterMock.checkForUpdates).toHaveBeenCalledTimes(1);

    // Fast-forward 4 hours
    await vi.advanceTimersByTimeAsync(4 * 60 * 60 * 1000);
    expect(autoUpdaterMock.checkForUpdates).toHaveBeenCalledTimes(2);

    // Fast-forward another 4 hours
    await vi.advanceTimersByTimeAsync(4 * 60 * 60 * 1000);
    expect(autoUpdaterMock.checkForUpdates).toHaveBeenCalledTimes(3);

    service.stop();
  });

  it("resets/reschedules timer when manual check occurs", async () => {
    mockIsPackaged.value = true;
    const service = new UpdateService();
    service.start();

    // Run manual check at t=10s (before the initial 30s check fires)
    await vi.advanceTimersByTimeAsync(10000);
    expect(autoUpdaterMock.checkForUpdates).not.toHaveBeenCalled();

    await service.checkForUpdates();
    expect(autoUpdaterMock.checkForUpdates).toHaveBeenCalledTimes(1);

    // Now, the initial 30s check should NOT fire at t=30s because the manual check reset the delay to 4h
    await vi.advanceTimersByTimeAsync(20000); // reaches t=30s total
    expect(autoUpdaterMock.checkForUpdates).toHaveBeenCalledTimes(1);

    // Fast forward to 4 hours since manual check (t = 10s + 4h)
    // We already advanced by 20s. We need 4h - 20s more:
    await vi.advanceTimersByTimeAsync(4 * 60 * 60 * 1000 - 20000);
    expect(autoUpdaterMock.checkForUpdates).toHaveBeenCalledTimes(2);

    service.stop();
  });

  it("clears the schedule when stopped", async () => {
    mockIsPackaged.value = true;
    const service = new UpdateService();
    service.start();

    service.stop();

    // Fast-forward time past the initial 30s
    await vi.advanceTimersByTimeAsync(30000);
    expect(autoUpdaterMock.checkForUpdates).not.toHaveBeenCalled();
  });
});
