import { app } from "electron";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { buildStageBoxCatalog } from "../../core/stageBoxes";
import {
  loadStageBoxCatalogFile,
  loadStageBoxTrackerRoutes,
  resolveTrackedDropBoxId,
  trackerRoutesById,
  type StageBoxTrackerRoute,
} from "../../core/stageBoxTracker";
import { stageName } from "../../core/stages";
import { compareBoxTimerRows, normalizeBoxTrackerSortOrder } from "../../core/boxTrackerSort";
import type {
  BoxTimerCatalogEntry,
  BoxTimerFarmStageOption,
  BoxTimerRow,
  BoxTimerState,
  BoxTrackerSortOrder,
} from "../../../shared/types";
import { IPC } from "../../../shared/ipc";
import { broadcast } from "./broadcast";
import { createLogger } from "../log";
import type { ChestEventPayload } from "./NotificationService";

const log = createLogger("boxTimers");

interface PersistedTimer {
  boxId: number;
  droppedAtMs: number;
}

interface PersistedFile {
  timers: PersistedTimer[];
  enabledBoxIds?: number[];
  cooldownSecondsByBoxId?: Record<string, number>;
  idealStageKeyByBoxId?: Record<string, number>;
  notifyWhenReadyByBoxId?: Record<string, boolean>;
  sortOrder?: BoxTrackerSortOrder;
  routeTimerEnabled?: boolean;
  routeTimerTime?: number | null;
  hasLeftHighestStage?: boolean;
  farmTimers?: Array<[number, number]>;
  clearCounts?: Array<[number, number]>;
  lastFarmTimes?: Array<[number, number]>;
  lastClearCounts?: Array<[number, number]>;
  sessionStartTimeMs?: number;
  sessionAccumulatedActiveTimeMs?: number;
  sessionActiveStartTimeMs?: number | null;
}

export class BoxTimerService {
  private readonly catalogFile = loadStageBoxCatalogFile();
  private readonly routes = loadStageBoxTrackerRoutes();
  private readonly routeById = trackerRoutesById(this.routes);
  private readonly boxById = new Map(buildStageBoxCatalog().items.map((b) => [b.id, b]));
  private readonly routeBoxIds: number[];
  private timers = new Map<number, number>();
  private enabledBoxIds = new Set<number>();
  private cooldownSecondsByBoxId = new Map<number, number>();
  private idealStageKeyByBoxId = new Map<number, number>();
  private notifyWhenReadyByBoxId = new Map<number, boolean>();
  private sortOrder: BoxTrackerSortOrder = "cooldown-first";
  private wasOnCooldown = new Map<number, boolean>();
  private onChestReady: ((payload: ChestEventPayload) => void) | null = null;
  private onChestDropped: ((payload: ChestEventPayload) => void) | null = null;
  private tickTimer: NodeJS.Timeout | null = null;
  private subscribers = 0;
  private currentStageKey = 0;
  private playerLogPath = "";
  private playerLogAvailable = false;

  // Custom properties from local features:
  private farmTimers = new Map<number, number>();
  private lastDroppedTimes = new Map<number, number>();
  private lastSaveReadTime = 0;
  private routeTimerEnabled = false;
  private routeTimerTime: number | null = null;
  private hasLeftHighestStage = false;
  private sessionDropsTotal = 0;
  private sessionDropsByLevel = new Map<number, number>();
  private sessionDropsByLevelAndGrade = new Map<string, number>();
  private sessionDropsPaused = false;
  private sessionCommon = 0;
  private sessionStageBoss = 0;
  private sessionActBoss = 0;
  private clearCounts = new Map<number, number>();
  private lastFarmTimes = new Map<number, number>();
  private lastClearCounts = new Map<number, number>();
  private prevStageWave = 0;

  // Session time properties
  private sessionStartTimeMs = Date.now();
  private sessionAccumulatedActiveTimeMs = 0;
  private sessionActiveStartTimeMs: number | null = Date.now();

  constructor() {
    this.routeBoxIds = [...this.routeById.keys()].sort(
      (a, b) => (this.boxById.get(a)?.level ?? 0) - (this.boxById.get(b)?.level ?? 0) || a - b,
    );
    this.load();
    this.seedWasOnCooldown();
  }

  setCurrentStageKey(key: number): void {
    this.onSaveRead(key, 0);
  }

  onSaveRead(key: number, stageWave: number): void {
    this.lastSaveReadTime = Date.now();

    for (const boxId of this.enabledBoxIds) {
      const route = this.routeById.get(boxId);
      if (route && route.idealStageKey === key) {
        if (this.currentStageKey === key && this.prevStageWave > 0) {
          if (stageWave < this.prevStageWave) {
            const current = this.clearCounts.get(boxId) ?? 0;
            this.clearCounts.set(boxId, current + 1);
            this.persist();
          }
        }
      }
    }

    this.prevStageWave = stageWave;

    if (this.currentStageKey === key) return;
    this.currentStageKey = key;
    this.tickRouteTimer();
    this.push();
  }

  startTick(): void {
    this.subscribers++;
    if (this.tickTimer) return;
    this.tickTimer = setInterval(() => this.push(), 1000);
  }

  stopTick(): void {
    this.subscribers = Math.max(0, this.subscribers - 1);
    if (this.subscribers > 0 || !this.tickTimer) return;
    clearInterval(this.tickTimer);
    this.tickTimer = null;
  }

  getState(): BoxTimerState {
    return this.buildState();
  }

  markDropped(boxId: number, _isManual = true, quantity = 1): BoxTimerState {
    const now = Date.now();
    const lastDropped = this.lastDroppedTimes.get(boxId);
    if (lastDropped !== undefined && now - lastDropped < 15000) {
      log.info(
        `Ignoring duplicate drop for boxId ${boxId} (last dropped ${now - lastDropped}ms ago)`,
      );
      return this.buildState();
    }
    this.lastDroppedTimes.set(boxId, now);

    const isTracked = this.routeById.has(boxId);
    if (isTracked && this.enabledBoxIds.has(boxId)) {
      this.timers.set(boxId, now);

      this.lastFarmTimes.set(boxId, this.farmTimers.get(boxId) ?? 0);
      this.lastClearCounts.set(boxId, this.clearCounts.get(boxId) ?? 0);

      this.farmTimers.set(boxId, 0);
      this.clearCounts.set(boxId, 0);

      if (this.routeTimerEnabled && this.routeTimerTime === null) {
        this.routeTimerTime = now;
        const highestStageKey = this.getHighestLevelTrackedStageKey();
        this.hasLeftHighestStage = this.currentStageKey !== highestStageKey;
      }

      const box = this.boxById.get(boxId);
      this.onChestDropped?.({
        boxId,
        name: box?.name ?? `Box ${boxId}`,
        level: box?.level ?? null,
      });
    }

    if (!this.sessionDropsPaused) {
      const box = this.boxById.get(boxId);
      const level = box?.level ?? Math.floor((boxId % 10000) / 10);
      this.sessionDropsByLevel.set(level, (this.sessionDropsByLevel.get(level) ?? 0) + quantity);

      let grade = box?.grade;
      if (!grade) {
        const prefix = Math.floor(boxId / 10000);
        if (prefix === 91) grade = "COMMON";
        else if (prefix === 92) grade = "RARE";
        else if (prefix === 93) grade = "LEGENDARY";
        else if (prefix === 94) grade = "IMMORTAL";
        else if (prefix === 95) grade = "ARCANA";
        else if (prefix === 96) grade = "BEYOND";
        else if (prefix === 97) grade = "CELESTIAL";
        else if (prefix === 98) grade = "DIVINE";
        else if (prefix === 99) grade = "COSMIC";
        else grade = "COMMON";
      }
      const compositeKey = `${level}_${grade}`;
      this.sessionDropsByLevelAndGrade.set(
        compositeKey,
        (this.sessionDropsByLevelAndGrade.get(compositeKey) ?? 0) + quantity,
      );

      const prefix = Math.floor(boxId / 10000);
      if (prefix === 91) {
        this.sessionCommon += quantity;
      } else if (prefix === 92 || prefix === 94 || prefix === 96 || prefix === 98) {
        this.sessionStageBoss += quantity;
      } else if (prefix === 93 || prefix === 95 || prefix === 97 || prefix === 99) {
        this.sessionActBoss += quantity;
      }
      this.sessionDropsTotal += quantity;
    }

    return this.commitState();
  }

  /** Start cooldown when Player.log reports a tracked stage boss box drop. */
  tryMarkDroppedFromLog(itemKey: number): boolean {
    const boxId = resolveTrackedDropBoxId(
      itemKey,
      this.enabledBoxIds,
      (id) => this.routeById.has(id),
      this.catalogFile,
    );
    if (boxId == null) return false;

    log.info(
      `Stage boss drop detected from Player.log (ItemKey ${itemKey} → Lv${this.boxById.get(boxId)?.level ?? "?"})`,
    );
    this.markDropped(boxId, false);
    return true;
  }

  setPlayerLogStatus(path: string, available: boolean): void {
    if (this.playerLogPath === path && this.playerLogAvailable === available) return;
    this.playerLogPath = path;
    this.playerLogAvailable = available;
    this.push();
  }

  clearTimer(boxId: number): BoxTimerState {
    this.timers.delete(boxId);
    this.wasOnCooldown.delete(boxId);
    this.lastDroppedTimes.delete(boxId);
    this.farmTimers.delete(boxId);
    this.clearCounts.delete(boxId);
    this.lastFarmTimes.delete(boxId);
    this.lastClearCounts.delete(boxId);
    return this.commitState();
  }

  setOnChestReady(callback: (payload: ChestEventPayload) => void): void {
    this.onChestReady = callback;
  }

  setOnChestDropped(callback: (payload: ChestEventPayload) => void): void {
    this.onChestDropped = callback;
  }

  setBoxTrackerNotify(boxId: number, enabled: boolean): BoxTimerState {
    if (!this.routeById.has(boxId)) return this.buildState();
    if (enabled) {
      this.notifyWhenReadyByBoxId.delete(boxId);
    } else {
      this.notifyWhenReadyByBoxId.set(boxId, false);
    }
    return this.commitState();
  }

  setSortOrder(sortOrder: BoxTrackerSortOrder): BoxTimerState {
    this.sortOrder = normalizeBoxTrackerSortOrder(sortOrder);
    return this.commitState();
  }

  setCooldownSeconds(boxId: number, cooldownSeconds: number): BoxTimerState {
    if (!this.routeById.has(boxId)) return this.buildState();
    const seconds = Math.max(60, Math.min(86_400, Math.round(cooldownSeconds)));
    this.cooldownSecondsByBoxId.set(boxId, seconds);
    return this.commitState();
  }

  clearCooldownOverride(boxId: number): BoxTimerState {
    this.cooldownSecondsByBoxId.delete(boxId);
    return this.commitState();
  }

  setFarmStageKey(boxId: number, stageKey: number): BoxTimerState {
    const route = this.routeById.get(boxId);
    if (!route || !route.dropStageKeys.includes(stageKey)) return this.buildState();
    if (stageKey === route.idealStageKey) {
      this.idealStageKeyByBoxId.delete(boxId);
    } else {
      this.idealStageKeyByBoxId.set(boxId, stageKey);
    }
    return this.commitState();
  }

  clearFarmStageOverride(boxId: number): BoxTimerState {
    this.idealStageKeyByBoxId.delete(boxId);
    return this.commitState();
  }

  /** Replace the visible timer set (e.g. preset chips). */
  setEnabledBoxIds(boxIds: number[]): BoxTimerState {
    const valid = boxIds.filter((id) => this.routeById.has(id));
    this.enabledBoxIds = new Set(valid);
    for (const boxId of [...this.timers.keys()]) {
      if (!this.enabledBoxIds.has(boxId)) this.timers.delete(boxId);
    }
    return this.commitState();
  }

  setRouteTimerEnabled(enabled: boolean): BoxTimerState {
    this.routeTimerEnabled = enabled;
    if (!enabled) {
      this.routeTimerTime = null;
      this.hasLeftHighestStage = false;
    }
    return this.commitState();
  }

  clearRouteTimer(): BoxTimerState {
    this.routeTimerTime = null;
    this.hasLeftHighestStage = false;
    return this.commitState();
  }

  resetSessionDrops(): BoxTimerState {
    this.sessionDropsTotal = 0;
    this.sessionDropsByLevel.clear();
    this.sessionDropsByLevelAndGrade.clear();
    this.sessionCommon = 0;
    this.sessionStageBoss = 0;
    this.sessionActBoss = 0;
    this.lastDroppedTimes.clear();
    this.sessionStartTimeMs = Date.now();
    this.sessionAccumulatedActiveTimeMs = 0;
    this.sessionActiveStartTimeMs = this.sessionDropsPaused ? null : Date.now();
    return this.commitState();
  }

  setSessionDropsPaused(paused: boolean): BoxTimerState {
    if (this.sessionDropsPaused !== paused) {
      const now = Date.now();
      if (paused) {
        if (this.sessionActiveStartTimeMs !== null) {
          this.sessionAccumulatedActiveTimeMs += now - this.sessionActiveStartTimeMs;
          this.sessionActiveStartTimeMs = null;
        }
      } else {
        this.sessionActiveStartTimeMs = now;
      }
      this.sessionDropsPaused = paused;
    }
    return this.commitState();
  }

  recordChestDrops(type: number, quantity: number): BoxTimerState {
    if (this.sessionDropsPaused) return this.buildState();
    if (type === 0) {
      this.sessionCommon += quantity;
    } else if (type === 1) {
      this.sessionStageBoss += quantity;
    } else if (type === 2) {
      this.sessionActBoss += quantity;
    } else {
      return this.buildState();
    }
    this.sessionDropsTotal += quantity;
    return this.commitState();
  }

  /** Reset timers and enabled routes after box_timers.json was deleted. */
  resetStorage(): BoxTimerState {
    this.timers.clear();
    this.enabledBoxIds.clear();
    this.cooldownSecondsByBoxId.clear();
    this.idealStageKeyByBoxId.clear();
    this.notifyWhenReadyByBoxId.clear();
    this.sortOrder = "cooldown-first";
    this.wasOnCooldown.clear();
    this.farmTimers.clear();
    this.clearCounts.clear();
    this.lastFarmTimes.clear();
    this.lastClearCounts.clear();
    this.lastDroppedTimes.clear();
    this.sessionStartTimeMs = Date.now();
    this.sessionAccumulatedActiveTimeMs = 0;
    this.sessionActiveStartTimeMs = Date.now();
    for (const id of this.defaultEnabledIds()) this.enabledBoxIds.add(id);
    return this.commitState();
  }

  private commitState(): BoxTimerState {
    this.persist();
    const state = this.buildState();
    broadcast(IPC.BOX_TIMERS, state);
    return state;
  }

  push(): void {
    broadcast(IPC.BOX_TIMERS, this.buildState());
  }

  private resolveCooldownSeconds(boxId: number): number {
    return this.cooldownSecondsByBoxId.get(boxId) ?? this.catalogFile.defaultCooldownSeconds ?? 720;
  }

  private seedWasOnCooldown(): void {
    const now = Date.now();
    for (const boxId of this.enabledBoxIds) {
      const droppedAt = this.timers.get(boxId);
      if (droppedAt === undefined) {
        this.wasOnCooldown.set(boxId, false);
        continue;
      }
      const cooldownSeconds = this.resolveCooldownSeconds(boxId);
      const elapsed = (now - droppedAt) / 1000;
      const remaining = Math.max(0, Math.ceil(cooldownSeconds - elapsed));
      this.wasOnCooldown.set(boxId, remaining > 0);
    }
  }

  private resolveNotifyWhenReady(boxId: number): boolean {
    if (!this.enabledBoxIds.has(boxId)) return false;
    const explicit = this.notifyWhenReadyByBoxId.get(boxId);
    return explicit ?? true;
  }

  private resolveFarmStage(boxId: number): {
    key: number;
    label: string;
    defaultKey: number;
    defaultLabel: string;
    isCustom: boolean;
    options: BoxTimerFarmStageOption[];
  } {
    const route = this.routeById.get(boxId);
    const defaultKey = route?.idealStageKey ?? 0;
    const defaultLabel = defaultKey > 0 ? stageName(defaultKey) : "—";
    const override = this.idealStageKeyByBoxId.get(boxId);
    const key = override ?? defaultKey;
    const options = this.buildFarmStageOptions(route);
    return {
      key,
      label: key > 0 ? stageName(key) : "—",
      defaultKey,
      defaultLabel,
      isCustom: override != null,
      options,
    };
  }

  private buildFarmStageOptions(
    route: StageBoxTrackerRoute | undefined,
  ): BoxTimerFarmStageOption[] {
    if (!route) return [];
    const wikiKey = route.idealStageKey;
    return route.dropStageKeys.map((stageKey) => ({
      stageKey,
      label: stageKey === wikiKey ? `${stageName(stageKey)} (recommended)` : stageName(stageKey),
    }));
  }

  private buildCatalog(): BoxTimerCatalogEntry[] {
    return this.routeBoxIds.map((boxId) => {
      const box = this.boxById.get(boxId);
      const route = this.routeById.get(boxId);
      const farm = this.resolveFarmStage(boxId);
      return {
        boxId,
        name: box?.name ?? `Box ${boxId}`,
        level: box?.level ?? null,
        idealStageKey: farm.key,
        idealStageLabel: farm.label,
        defaultIdealStageKey: farm.defaultKey,
        defaultIdealStageLabel: farm.defaultLabel,
        idealStageIsCustom: farm.isCustom,
        farmStageOptions: farm.options,
        dropStageRangeLabel: route?.dropStageRangeLabel ?? "—",
        cooldownSeconds: this.resolveCooldownSeconds(boxId),
        cooldownIsCustom: this.cooldownSecondsByBoxId.has(boxId),
        enabled: this.enabledBoxIds.has(boxId),
        notifyWhenReady: this.resolveNotifyWhenReady(boxId),
      };
    });
  }

  private buildRow(boxId: number, now: number): BoxTimerRow {
    const box = this.boxById.get(boxId);
    const cooldownSeconds = this.resolveCooldownSeconds(boxId);
    const droppedAt = this.timers.get(boxId);
    let remainingSeconds = 0;
    let active = false;
    let progress = 0;

    if (droppedAt !== undefined) {
      const elapsed = (now - droppedAt) / 1000;
      remainingSeconds = Math.max(0, Math.ceil(cooldownSeconds - elapsed));
      active = remainingSeconds > 0;
      progress = Math.min(1, elapsed / cooldownSeconds);
      if (!active) {
        this.timers.delete(boxId);
        this.persist();
      }
    }

    const farm = this.resolveFarmStage(boxId);
    const atIdealStage = farm.key > 0 && this.currentStageKey === farm.key;

    return {
      boxId,
      name: box?.name ?? `Box ${boxId}`,
      level: box?.level ?? null,
      idealStageKey: farm.key,
      idealStageLabel: farm.label,
      cooldownSeconds,
      cooldownIsCustom: this.cooldownSecondsByBoxId.has(boxId),
      active,
      remainingSeconds,
      progress,
      status: active ? "cooldown" : "ready",
      atIdealStage,
      farmTimeSeconds: this.farmTimers.get(boxId) ?? 0,
      clearCount: this.clearCounts.get(boxId) ?? 0,
      lastFarmTimeSeconds: this.lastFarmTimes.get(boxId) ?? 0,
      lastClearCount: this.lastClearCounts.get(boxId) ?? 0,
    };
  }

  private getHighestLevelTrackedStageKey(): number {
    let highestStageKey = 0;
    let maxLevel = -1;
    for (const boxId of this.enabledBoxIds) {
      const box = this.boxById.get(boxId);
      const level = box?.level ?? 0;
      if (level > maxLevel) {
        maxLevel = level;
        const farm = this.resolveFarmStage(boxId);
        highestStageKey = farm.key;
      }
    }
    return highestStageKey;
  }

  private tickRouteTimer(): void {
    if (!this.routeTimerEnabled || this.routeTimerTime === null) return;

    const now = Date.now();
    const elapsed = (now - this.routeTimerTime) / 1000;
    const limit = 20 * 60; // 20 minutes

    if (elapsed >= limit) {
      this.routeTimerTime = null;
      this.hasLeftHighestStage = false;
      this.persist();
      return;
    }

    const highestStageKey = this.getHighestLevelTrackedStageKey();
    if (highestStageKey > 0) {
      if (this.currentStageKey !== highestStageKey) {
        if (!this.hasLeftHighestStage) {
          this.hasLeftHighestStage = true;
          this.persist();
        }
      } else {
        if (this.hasLeftHighestStage) {
          this.routeTimerTime = null;
          this.hasLeftHighestStage = false;
          this.persist();
        }
      }
    }
  }

  private tickFarmTimers(): void {
    const now = Date.now();
    if (now - this.lastSaveReadTime > 60000) return;

    let updated = false;
    for (const boxId of this.enabledBoxIds) {
      const farm = this.resolveFarmStage(boxId);
      if (farm.key > 0 && farm.key === this.currentStageKey) {
        this.farmTimers.set(boxId, (this.farmTimers.get(boxId) ?? 0) + 1);
        updated = true;
      }
    }
    if (updated) {
      this.persist();
    }
  }

  tick(): void {
    this.tickRouteTimer();
    this.tickFarmTimers();
    if (this.subscribers > 0) {
      broadcast(IPC.BOX_TIMERS, this.buildState());
    }
  }

  private buildState(): BoxTimerState {
    const now = Date.now();
    const rows: BoxTimerRow[] = [];
    const readyNotifications: ChestEventPayload[] = [];

    for (const boxId of this.routeBoxIds) {
      if (!this.enabledBoxIds.has(boxId)) {
        this.wasOnCooldown.delete(boxId);
        continue;
      }
      const prevOnCooldown = this.wasOnCooldown.get(boxId) ?? false;
      const row = this.buildRow(boxId, now);
      if (prevOnCooldown && !row.active && this.resolveNotifyWhenReady(boxId)) {
        readyNotifications.push({ boxId, name: row.name, level: row.level });
      }
      this.wasOnCooldown.set(boxId, row.active);
      rows.push(row);
    }

    for (const payload of readyNotifications) {
      this.onChestReady?.(payload);
    }

    rows.sort((a, b) => compareBoxTimerRows(a, b, this.sortOrder));

    const readyCount = rows.filter((r) => r.status === "ready").length;
    const cooldownCount = rows.filter((r) => r.status === "cooldown").length;

    let routeTimerRemainingSeconds: number | null = null;
    let routeTimerProgress = 0;
    if (this.routeTimerEnabled && this.routeTimerTime !== null) {
      const elapsed = (now - this.routeTimerTime) / 1000;
      const limit = 20 * 60; // 20 minutes
      const rem = Math.ceil(limit - elapsed);
      if (rem <= 0) {
        this.routeTimerTime = null;
        this.hasLeftHighestStage = false;
        this.persist();
      } else {
        routeTimerRemainingSeconds = rem;
        routeTimerProgress = elapsed / limit;
      }
    }

    return {
      rows,
      catalog: this.buildCatalog(),
      enabledCount: this.enabledBoxIds.size,
      readyCount,
      cooldownCount,
      sortOrder: this.sortOrder,
      currentStageKey: this.currentStageKey,
      defaultCooldownSeconds: this.catalogFile.defaultCooldownSeconds ?? 720,
      playerLogPath: this.playerLogPath,
      playerLogAvailable: this.playerLogAvailable,
      disclaimer: "Timers are approximate. The cooldown starts when the box drops or is reset.",
      routeTimerEnabled: this.routeTimerEnabled,
      routeTimerRemainingSeconds,
      routeTimerProgress,
      sessionDrops: {
        total: this.sessionDropsTotal,
        byLevel: Object.fromEntries(this.sessionDropsByLevel.entries()),
        byLevelAndGrade: Object.fromEntries(this.sessionDropsByLevelAndGrade.entries()),
        common: this.sessionCommon,
        stageBoss: this.sessionStageBoss,
        actBoss: this.sessionActBoss,
        paused: this.sessionDropsPaused,
        startTimeMs: this.sessionStartTimeMs,
        activeTimeMs:
          this.sessionAccumulatedActiveTimeMs +
          (this.sessionActiveStartTimeMs !== null ? Date.now() - this.sessionActiveStartTimeMs : 0),
      },
    };
  }

  private defaultEnabledIds(): number[] {
    const preferred = [920151, 920201, 920301, 920401];
    const picked = preferred.filter((id) => this.routeById.has(id));
    return picked.length > 0 ? picked : this.routeBoxIds.slice(0, 4);
  }

  private persistPath(): string {
    try {
      return join(app.getPath("userData"), "box_timers.json");
    } catch {
      return join(process.cwd(), "box_timers.json");
    }
  }

  private load(): void {
    const path = this.persistPath();
    if (!existsSync(path)) {
      for (const id of this.defaultEnabledIds()) this.enabledBoxIds.add(id);
      return;
    }
    try {
      const raw = JSON.parse(readFileSync(path, "utf-8")) as PersistedFile;
      for (const t of raw.timers ?? []) {
        if (t.boxId && t.droppedAtMs) this.timers.set(t.boxId, t.droppedAtMs);
      }
      for (const [boxId, seconds] of Object.entries(raw.cooldownSecondsByBoxId ?? {})) {
        const id = Number(boxId);
        if (id > 0 && seconds > 0 && this.routeById.has(id)) {
          this.cooldownSecondsByBoxId.set(id, seconds);
        }
      }
      for (const [boxId, stageKey] of Object.entries(raw.idealStageKeyByBoxId ?? {})) {
        const id = Number(boxId);
        const key = Number(stageKey);
        const route = this.routeById.get(id);
        if (id > 0 && key > 0 && route?.dropStageKeys.includes(key)) {
          if (key === route.idealStageKey) continue;
          this.idealStageKeyByBoxId.set(id, key);
        }
      }
      for (const [boxId, notify] of Object.entries(raw.notifyWhenReadyByBoxId ?? {})) {
        const id = Number(boxId);
        if (id > 0 && this.routeById.has(id)) {
          this.notifyWhenReadyByBoxId.set(id, Boolean(notify));
        }
      }
      this.sortOrder = normalizeBoxTrackerSortOrder(raw.sortOrder);
      const enabled = raw.enabledBoxIds?.filter((id) => this.routeById.has(id)) ?? [];
      if (enabled.length > 0) {
        for (const id of enabled) this.enabledBoxIds.add(id);
      } else {
        for (const id of this.defaultEnabledIds()) this.enabledBoxIds.add(id);
      }

      this.routeTimerEnabled = raw.routeTimerEnabled ?? false;
      this.routeTimerTime = raw.routeTimerTime ?? null;
      this.hasLeftHighestStage = raw.hasLeftHighestStage ?? false;

      const farmTimersRaw = raw.farmTimers ?? [];
      for (const [boxId, secs] of farmTimersRaw) {
        this.farmTimers.set(boxId, secs);
      }

      const clearCountsRaw = raw.clearCounts ?? [];
      for (const [boxId, val] of clearCountsRaw) {
        this.clearCounts.set(boxId, val);
      }
      const lastFarmTimesRaw = raw.lastFarmTimes ?? [];
      for (const [boxId, val] of lastFarmTimesRaw) {
        this.lastFarmTimes.set(boxId, val);
      }
      const lastClearCountsRaw = raw.lastClearCounts ?? [];
      for (const [boxId, val] of lastClearCountsRaw) {
        this.lastClearCounts.set(boxId, val);
      }
      this.sessionStartTimeMs = raw.sessionStartTimeMs ?? Date.now();
      this.sessionAccumulatedActiveTimeMs = raw.sessionAccumulatedActiveTimeMs ?? 0;
      this.sessionActiveStartTimeMs = this.sessionDropsPaused ? null : Date.now();
    } catch {
      for (const id of this.defaultEnabledIds()) this.enabledBoxIds.add(id);
    }
    this.seedWasOnCooldown();
  }

  private persist(): void {
    const path = this.persistPath();
    mkdirSync(dirname(path), { recursive: true });
    const timers: PersistedTimer[] = [...this.timers.entries()].map(([boxId, droppedAtMs]) => ({
      boxId,
      droppedAtMs,
    }));
    const cooldownSecondsByBoxId = Object.fromEntries(this.cooldownSecondsByBoxId);
    const idealStageKeyByBoxId = Object.fromEntries(this.idealStageKeyByBoxId);
    const notifyWhenReadyByBoxId = Object.fromEntries(
      [...this.notifyWhenReadyByBoxId.entries()].filter(([, enabled]) => !enabled),
    );
    writeFileSync(
      path,
      JSON.stringify(
        {
          timers,
          enabledBoxIds: [...this.enabledBoxIds],
          cooldownSecondsByBoxId,
          idealStageKeyByBoxId,
          notifyWhenReadyByBoxId,
          sortOrder: this.sortOrder,
          routeTimerEnabled: this.routeTimerEnabled,
          routeTimerTime: this.routeTimerTime,
          hasLeftHighestStage: this.hasLeftHighestStage,
          farmTimers: [...this.farmTimers.entries()],
          clearCounts: [...this.clearCounts.entries()],
          lastFarmTimes: [...this.lastFarmTimes.entries()],
          lastClearCounts: [...this.lastClearCounts.entries()],
          sessionStartTimeMs: this.sessionStartTimeMs,
          sessionAccumulatedActiveTimeMs: this.sessionAccumulatedActiveTimeMs,
          sessionActiveStartTimeMs: this.sessionActiveStartTimeMs,
        },
        null,
        2,
      ),
    );
  }
}
