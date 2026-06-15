import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import type { ResolvedInventoryRow } from "../../shared/types";

vi.mock("electron", () => ({
  app: {
    getPath: () => userDataDir,
  },
  BrowserWindow: {
    getAllWindows: () => [],
  },
}));

let userDataDir = "";

describe("BestOffersService", () => {
  beforeEach(() => {
    userDataDir = mkdtempSync(join(tmpdir(), "tbh-best-offers-"));
  });

  afterEach(() => {
    rmSync(userDataDir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  async function loadService() {
    vi.resetModules();
    const { BestOffersService } = await import("../../src/main/services/BestOffersService");
    return new BestOffersService();
  }

  it("loads cache if exists", async () => {
    const cachePath = join(userDataDir, "best_offers_brl.json");
    const testData = {
      fetchedUtc: "2026-06-14T12:00:00Z",
      items: [
        {
          itemKey: 1,
          name: "Test Sword",
          grade: "Legendary",
          marketHashName: "Test Sword",
          count: 1,
          buyOrders: [{ price: 10.0, priceRaw: "R$ 10,00", quantity: 5 }],
          highestBuyOrder: 10.0,
          highestBuyOrderRaw: "R$ 10,00",
          fetchedUtc: "2026-06-14T12:00:00Z",
        },
      ],
    };
    writeFileSync(cachePath, JSON.stringify(testData));

    const svc = await loadService();
    svc.loadCache("BRL");

    const state = svc.getState();
    expect(state.items).toHaveLength(1);
    expect(state.items[0].name).toBe("Test Sword");
    expect(state.items[0].highestBuyOrder).toBe(10.0);
  });

  it("saves cache on successful scan", async () => {
    const svc = await loadService();

    // Mock nameids cache
    const nameidsPath = join(userDataDir, "item_nameids.json");
    writeFileSync(nameidsPath, JSON.stringify({ "Test Item": "12345" }));

    // Mock fetch for listing HTML page and histogram
    const mockFetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes("listings/")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          text: () => Promise.resolve("Market_LoadOrderSpread( 12345 );"),
        } as unknown as Response);
      }
      if (url.includes("itemordershistogram")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              success: 1,
              buy_order_graph: [
                [10.0, 5], // price 10.0, cumulative 5 (quantity 5)
                [9.0, 12], // price 9.0, cumulative 12 (quantity 7)
              ],
            }),
        } as unknown as Response);
      }
      return Promise.reject(new Error("unexpected url"));
    });
    globalThis.fetch = mockFetch;

    const inventory: ResolvedInventoryRow[] = [
      {
        itemKey: 1,
        name: "Test Item",
        grade: "Legendary",
        type: "GEAR",
        level: 80,
        marketTradable: true,
        marketHashName: "Test Item",
        count: 2,
        inUseCount: 0,
        chaoticCount: 0,
        known: true,
        priceRaw: null,
        unitPrice: null,
        priceSource: null,
        lowestPrice: null,
        medianPrice: null,
        lowestPriceRaw: null,
        medianPriceRaw: null,
        value: null,
        inventoryCount: 2,
        stashCount: 0,
        tradingCount: 0,
      },
    ];

    const state = await svc.scan(inventory, "BRL");
    expect(state.items).toHaveLength(1);
    expect(state.items[0].highestBuyOrder).toBe(10.0);
    expect(state.items[0].buyOrders).toHaveLength(2);
    expect(state.items[0].buyOrders[0]).toEqual({ price: 10.0, priceRaw: "R$ 10,00", quantity: 5 });
    expect(state.items[0].buyOrders[1]).toEqual({ price: 9.0, priceRaw: "R$ 9,00", quantity: 7 });

    // Verify cache file exists
    const cachePath = join(userDataDir, "best_offers_brl.json");
    expect(existsSync(cachePath)).toBe(true);
    const cached = JSON.parse(readFileSync(cachePath, "utf-8"));
    expect(cached.items).toHaveLength(1);
    expect(cached.items[0].name).toBe("Test Item");
  });

  it("handles item_nameid parsing from steam listings when not cached", async () => {
    const svc = await loadService();

    // Mock fetch for both listing page and histogram
    const mockFetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes("listings/")) {
        // Mock steam market listing HTML page containing item_nameid
        return Promise.resolve({
          ok: true,
          status: 200,
          text: () => Promise.resolve("var g_rgWalletInfo = {}; Market_LoadOrderSpread( 54321 );"),
        } as unknown as Response);
      }
      if (url.includes("itemordershistogram")) {
        expect(url).toContain("item_nameid=54321");
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              success: 1,
              buy_order_graph: [[100.0, 1]],
            }),
        } as unknown as Response);
      }
      return Promise.reject(new Error("unexpected url"));
    });
    globalThis.fetch = mockFetch;

    const inventory: ResolvedInventoryRow[] = [
      {
        itemKey: 2,
        name: "Epic Weapon",
        grade: "Epic",
        type: "GEAR",
        level: 70,
        marketTradable: true,
        marketHashName: "Epic Weapon",
        count: 1,
        inUseCount: 0,
        chaoticCount: 0,
        known: true,
        priceRaw: null,
        unitPrice: null,
        priceSource: null,
        lowestPrice: null,
        medianPrice: null,
        lowestPriceRaw: null,
        medianPriceRaw: null,
        value: null,
        inventoryCount: 1,
        stashCount: 0,
        tradingCount: 0,
      },
    ];

    const state = await svc.scan(inventory, "BRL");
    expect(state.items).toHaveLength(1);
    expect(state.items[0].highestBuyOrder).toBe(100.0);

    // Verify item_nameid was cached
    const nameidsPath = join(userDataDir, "item_nameids.json");
    expect(existsSync(nameidsPath)).toBe(true);
    const nameids = JSON.parse(readFileSync(nameidsPath, "utf-8"));
    expect(nameids["Epic Weapon"]).toBe("54321");
  });

  it("can cancel scanning early", async () => {
    const svc = await loadService();

    // Mock fetch to cancel scanning
    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("listings/")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          text: () => Promise.resolve("Market_LoadOrderSpread( 1 );"),
        } as unknown as Response);
      }
      if (url.includes("itemordershistogram")) {
        svc.cancel(); // Cancel immediately during first scan
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ success: 1, buy_order_graph: [[5.0, 2]] }),
        } as unknown as Response);
      }
      return Promise.reject(new Error("unexpected url"));
    });
    globalThis.fetch = mockFetch;

    const nameidsPath = join(userDataDir, "item_nameids.json");
    writeFileSync(nameidsPath, JSON.stringify({ "Item 1": "1", "Item 2": "2" }));

    const inventory: ResolvedInventoryRow[] = [
      {
        itemKey: 1,
        name: "Item 1",
        grade: "Common",
        type: "GEAR",
        level: 1,
        marketTradable: true,
        marketHashName: "Item 1",
        count: 1,
        inUseCount: 0,
        chaoticCount: 0,
        known: true,
        priceRaw: null,
        unitPrice: null,
        priceSource: null,
        lowestPrice: null,
        medianPrice: null,
        lowestPriceRaw: null,
        medianPriceRaw: null,
        value: null,
        inventoryCount: 1,
        stashCount: 0,
        tradingCount: 0,
      },
      {
        itemKey: 2,
        name: "Item 2",
        grade: "Common",
        type: "GEAR",
        level: 1,
        marketTradable: true,
        marketHashName: "Item 2",
        count: 1,
        inUseCount: 0,
        chaoticCount: 0,
        known: true,
        priceRaw: null,
        unitPrice: null,
        priceSource: null,
        lowestPrice: null,
        medianPrice: null,
        lowestPriceRaw: null,
        medianPriceRaw: null,
        value: null,
        inventoryCount: 1,
        stashCount: 0,
        tradingCount: 0,
      },
    ];

    const state = await svc.scan(inventory, "BRL");
    // Should cancel after item 1 and not process item 2
    expect(mockFetch).toHaveBeenCalledTimes(2); // 1 listings + 1 histogram for Item 1
    expect(state.items).toHaveLength(2); // Lists all inventory items

    // Item 1 was processed and saved incrementally before cancellation stopped the loop
    const item1 = state.items.find((item) => item.name === "Item 1");
    const item2 = state.items.find((item) => item.name === "Item 2");
    expect(item1?.highestBuyOrder).toBe(5.0);
    expect(item2?.highestBuyOrder).toBeNull();

    const cachePath = join(userDataDir, "best_offers_brl.json");
    expect(existsSync(cachePath)).toBe(true); // Saved incrementally!
  });
});
