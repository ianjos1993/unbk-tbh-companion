import { app } from "electron";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type {
  BestOfferItem,
  BestOffersState,
  ResolvedInventoryRow,
  BestOffersProgress,
} from "../../../shared/types";
import { currencyCode, formatMoney, steamMarketListingUrl } from "../../core/steamPrice";
import { IPC } from "../../../shared/ipc";
import { broadcast } from "./broadcast";

const DELAY_MS = 1500;
const FRESH_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export class BestOffersService {
  private running = false;
  private cancelled = false;
  private items: BestOfferItem[] = [];
  private lastFetchedUtc: string | null = null;
  private progress: BestOffersProgress = { done: 0, total: 0, current: "", running: false };

  constructor() {}

  private cachePath(currency: string): string {
    const name = `best_offers_${currency.toLowerCase()}.json`;
    try {
      return join(app.getPath("userData"), name);
    } catch {
      return join(process.cwd(), name);
    }
  }

  loadCache(currency: string): void {
    const path = this.cachePath(currency);
    if (!existsSync(path)) {
      this.items = [];
      this.lastFetchedUtc = null;
      return;
    }
    try {
      const raw = JSON.parse(readFileSync(path, "utf-8"));
      this.items = raw.items ?? [];
      this.lastFetchedUtc = raw.fetchedUtc ?? null;
    } catch {
      this.items = [];
      this.lastFetchedUtc = null;
    }
  }

  private saveCache(currency: string): void {
    const path = this.cachePath(currency);
    try {
      writeFileSync(
        path,
        JSON.stringify(
          {
            fetchedUtc: this.lastFetchedUtc,
            items: this.items,
          },
          null,
          2,
        ),
      );
    } catch (err) {
      console.error("Failed to save best offers cache:", err);
    }
  }

  private loadItemNameids(): Record<string, string> {
    try {
      const path = join(app.getPath("userData"), "item_nameids.json");
      if (!existsSync(path)) return {};
      return JSON.parse(readFileSync(path, "utf-8"));
    } catch {
      try {
        const path = join(process.cwd(), "item_nameids.json");
        if (!existsSync(path)) return {};
        return JSON.parse(readFileSync(path, "utf-8"));
      } catch {
        return {};
      }
    }
  }

  private saveItemNameids(map: Record<string, string>): void {
    const path = (() => {
      try {
        return join(app.getPath("userData"), "item_nameids.json");
      } catch {
        return join(process.cwd(), "item_nameids.json");
      }
    })();
    try {
      writeFileSync(path, JSON.stringify(map, null, 2));
    } catch (err) {
      console.error("Failed to save item_nameids:", err);
    }
  }

  getState(inventoryRows?: ResolvedInventoryRow[]): BestOffersState {
    if (!inventoryRows) {
      return {
        items: this.items,
        running: this.running,
        progress: this.running ? this.progress : undefined,
      };
    }

    const cachedMap = new Map(this.items.map((item) => [item.marketHashName, item]));
    const finalItems: BestOfferItem[] = inventoryRows
      .filter((r) => r.count > 0 && r.marketTradable && r.marketHashName)
      .map((r) => {
        const name = r.marketHashName!;
        const cached = cachedMap.get(name);
        return {
          itemKey: r.itemKey,
          name: r.name,
          grade: r.grade,
          marketHashName: name,
          count: r.count,
          buyOrders: cached?.buyOrders ?? [],
          highestBuyOrder: cached?.highestBuyOrder ?? null,
          highestBuyOrderRaw: cached?.highestBuyOrderRaw ?? null,
          fetchedUtc: cached?.fetchedUtc ?? "",
        };
      });

    finalItems.sort((a, b) => {
      const aVal = a.highestBuyOrder;
      const bVal = b.highestBuyOrder;
      const aHas = aVal !== null && aVal !== undefined;
      const bHas = bVal !== null && bVal !== undefined;
      if (aHas && bHas) {
        return bVal - aVal;
      }
      if (aHas) return -1;
      if (bHas) return 1;
      return a.name.localeCompare(b.name);
    });

    return {
      items: finalItems,
      running: this.running,
      progress: this.running ? this.progress : undefined,
    };
  }

  cancel(): void {
    if (this.running) {
      this.cancelled = true;
    }
  }

  private isFresh(item: BestOfferItem | undefined, now = Date.now()): boolean {
    if (!item || !item.fetchedUtc) return false;
    return now - Date.parse(item.fetchedUtc) < FRESH_TTL_MS;
  }

  private async sleepUntil(ms: number): Promise<void> {
    const step = 100;
    let left = ms;
    while (left > 0 && !this.cancelled) {
      await new Promise((r) => setTimeout(r, Math.min(step, left)));
      left -= step;
    }
  }

  async scan(
    inventoryRows: ResolvedInventoryRow[] | null,
    currency: string,
    force = false,
  ): Promise<BestOffersState> {
    if (this.running) return this.getState(inventoryRows ?? undefined);
    this.running = true;
    this.cancelled = false;

    const targets = inventoryRows
      ? inventoryRows.filter((r) => r.count > 0 && r.marketTradable && r.marketHashName)
      : [];

    this.progress = { done: 0, total: targets.length, current: "", running: true };
    broadcast(IPC.ON_BEST_OFFERS_PROGRESS, this.progress);

    this.loadCache(currency);
    const nameids = this.loadItemNameids();
    let delay = DELAY_MS;
    const now = Date.now();

    for (let i = 0; i < targets.length; i++) {
      if (this.cancelled) break;
      const row = targets[i];
      const name = row.marketHashName!;

      // Check if fresh in cache
      const cachedMap = new Map(this.items.map((item) => [item.marketHashName, item]));
      const cached = cachedMap.get(name);
      if (!force && this.isFresh(cached, now)) {
        this.progress = {
          done: i + 1,
          total: targets.length,
          current: `${row.name} (cached)`,
          running: true,
        };
        broadcast(IPC.ON_BEST_OFFERS_PROGRESS, this.progress);
        continue;
      }

      this.progress = { done: i, total: targets.length, current: row.name, running: true };
      broadcast(IPC.ON_BEST_OFFERS_PROGRESS, this.progress);

      try {
        const buyOrders: { price: number; priceRaw: string; quantity: number }[] = [];

        // 1. Fetch the listing page HTML
        const url = steamMarketListingUrl(name);
        const res = await fetch(url, {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          },
        });

        if (res.status === 429) {
          delay = Math.min(delay * 2, 60000);
          i--; // retry this item
          this.progress = {
            done: i + 1,
            total: targets.length,
            current: `${row.name} (rate-limited, waiting ${Math.round(delay / 1000)}s)`,
            running: true,
          };
          broadcast(IPC.ON_BEST_OFFERS_PROGRESS, this.progress);
          await this.sleepUntil(delay);
          continue;
        }

        delay = DELAY_MS;

        if (res.ok) {
          const html = await res.text();

          // Try to extract queryData from window.SSR.renderContext
          const renderContextMatch = html.match(
            /window\.SSR\.renderContext\s*=\s*JSON\.parse\(\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*\)/,
          );
          if (renderContextMatch) {
            try {
              const renderContextStr = JSON.parse(renderContextMatch[1]);
              const renderContext = JSON.parse(renderContextStr);
              if (renderContext.queryData) {
                const queryData = JSON.parse(renderContext.queryData);
                const queries = queryData.queries || [];
                const orderbookQuery = queries.find(
                  (q: Record<string, unknown>) =>
                    Array.isArray(q.queryKey) &&
                    q.queryKey[0] === "market" &&
                    q.queryKey[1] === "orderbook",
                ) as { state?: { data?: { rgCompactBuyOrders?: number[] } } } | undefined;
                if (orderbookQuery && orderbookQuery.state?.data) {
                  const data = orderbookQuery.state.data;
                  const compact = data.rgCompactBuyOrders || [];
                  for (let k = 0; k < compact.length; k += 2) {
                    const priceCents = compact[k];
                    const qty = compact[k + 1];
                    if (typeof priceCents === "number" && typeof qty === "number") {
                      const price = priceCents / 100;
                      buyOrders.push({
                        price,
                        priceRaw: formatMoney(price, currency),
                        quantity: qty,
                      });
                    }
                  }
                }
              }
            } catch (err) {
              console.error(`Failed to parse renderContext queryData for ${name}:`, err);
            }
          }

          // Fallback to legacy item_nameid + histogram logic if queryData wasn't found or parsed
          if (buyOrders.length === 0) {
            let nameid = nameids[name];
            if (!nameid) {
              const match =
                html.match(/Market_LoadOrderSpread\(\s*(\d+)/) ||
                html.match(/item_nameid\s*:\s*(\d+)/) ||
                html.match(/item_nameid\s*=\s*(\d+)/) ||
                html.match(/"item_nameid"\s*:\s*"(\d+)"/);
              if (match && match[1]) {
                nameid = match[1];
                nameids[name] = nameid;
                this.saveItemNameids(nameids);
              }
            }

            if (nameid) {
              const code = currencyCode(currency);
              const histUrl = `https://steamcommunity.com/market/itemordershistogram?country=BR&language=portuguese&currency=${code}&item_nameid=${nameid}&two_factor=0`;
              const histRes = await fetch(histUrl, {
                headers: { "User-Agent": "Mozilla/5.0 (TBH Companion)" },
              });

              if (histRes.status === 429) {
                delay = Math.min(delay * 2, 60000);
                i--; // retry this item
                this.progress = {
                  done: i + 1,
                  total: targets.length,
                  current: `${row.name} (rate-limited, waiting ${Math.round(delay / 1000)}s)`,
                  running: true,
                };
                broadcast(IPC.ON_BEST_OFFERS_PROGRESS, this.progress);
                await this.sleepUntil(delay);
                continue;
              }

              delay = DELAY_MS;
              if (histRes.ok) {
                const data = await histRes.json();
                if (data.success === 1 || data.success === true) {
                  let lastCumulative = 0;
                  const graph = data.buy_order_graph ?? [];
                  for (const point of graph) {
                    if (!Array.isArray(point) || point.length < 2) continue;
                    const price = Number(point[0]);
                    const cumulative = Number(point[1]);
                    if (Number.isNaN(price) || Number.isNaN(cumulative)) continue;
                    const quantity = cumulative - lastCumulative;
                    lastCumulative = cumulative;
                    if (quantity > 0) {
                      buyOrders.push({
                        price,
                        priceRaw: formatMoney(price, currency),
                        quantity,
                      });
                    }
                  }
                }
              }
            }
          }
        }

        // Incrementally save (even if buyOrders is empty, to mark it as fresh)
        buyOrders.sort((a, b) => b.price - a.price);
        const top4 = buyOrders.slice(0, 4);
        const highest = top4[0] ?? null;

        const updatedItem: BestOfferItem = {
          itemKey: row.itemKey,
          name: row.name,
          grade: row.grade,
          marketHashName: name,
          count: row.count,
          buyOrders: top4,
          highestBuyOrder: highest ? highest.price : null,
          highestBuyOrderRaw: highest ? highest.priceRaw : null,
          fetchedUtc: new Date().toISOString(),
        };

        const updatedMap2 = new Map(this.items.map((item) => [item.marketHashName, item]));
        updatedMap2.set(name, updatedItem);
        const finalItems = [...updatedMap2.values()];
        finalItems.sort((a, b) => {
          const aVal = a.highestBuyOrder;
          const bVal = b.highestBuyOrder;
          const aHas = aVal !== null && aVal !== undefined;
          const bHas = bVal !== null && bVal !== undefined;
          if (aHas && bHas) {
            return bVal - aVal;
          }
          if (aHas) return -1;
          if (bHas) return 1;
          return a.name.localeCompare(b.name);
        });
        this.items = finalItems;
        this.lastFetchedUtc = new Date().toISOString();
        this.saveCache(currency);
      } catch (err) {
        console.error(`Error scanning buy orders for ${name}:`, err);
      }

      this.progress.done = i + 1;
      broadcast(IPC.ON_BEST_OFFERS_PROGRESS, this.progress);

      if (i < targets.length - 1 && !this.cancelled) {
        await this.sleepUntil(delay);
      }
    }

    this.running = false;
    this.progress.running = false;
    broadcast(IPC.ON_BEST_OFFERS_PROGRESS, this.progress);
    return this.getState(inventoryRows ?? undefined);
  }
}
