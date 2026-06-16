import { useEffect, useState } from "react";
import { useTbhContext } from "../context/tbhContext";
import type { BestOffersState, BestOffersProgress, BestOfferItem } from "../../../shared/types";
import { t } from "../../core/i18n";
import { reportIpcError } from "../lib/reportError";
import { formatMoney } from "../../core/steamPrice";

export function Offers() {
  const { language, config } = useTbhContext();
  const currency = config?.currency ?? "USD";
  const [state, setState] = useState<BestOffersState | null>(null);
  const [progress, setProgress] = useState<BestOffersProgress | null>(null);
  const [filterText, setFilterText] = useState("");
  const [sortBy, setSortBy] = useState<
    "val-desc" | "val-asc" | "total-desc" | "total-asc" | "alpha-asc" | "alpha-desc"
  >("val-desc");
  const [offerAvailability, setOfferAvailability] = useState<"all" | "available" | "unavailable">(
    "all",
  );

  const loadState = () => {
    window.tbh.getBestOffers().then(setState).catch(reportIpcError);
  };

  useEffect(() => {
    loadState();

    const off = window.tbh.onBestOffersProgress((p) => {
      setProgress(p);
      loadState();
    });

    return () => {
      off();
    };
  }, []);

  const onScan = async (force = false) => {
    try {
      const res = await window.tbh.refreshBestOffers(force);
      setState(res);
    } catch (err) {
      reportIpcError(err);
    }
  };

  const onCancel = () => {
    window.tbh.cancelBestOffers();
  };

  const calculateStackValuation = (item: BestOfferItem) => {
    let remaining = item.count;
    let total = 0;
    if (item.buyOrders.length === 0) return 0;
    for (const bo of item.buyOrders) {
      const qtyToSell = Math.min(remaining, bo.quantity);
      total += qtyToSell * bo.price;
      remaining -= qtyToSell;
      if (remaining <= 0) break;
    }
    // If there are still items remaining, value them at the lowest buy order price
    if (remaining > 0 && item.buyOrders.length > 0) {
      const lowestPrice = item.buyOrders[item.buyOrders.length - 1].price;
      total += remaining * lowestPrice;
    }
    return total;
  };

  const getBreakdownText = (item: BestOfferItem) => {
    if (item.buyOrders.length === 0) return "";
    let remaining = item.count;
    const parts: string[] = [];
    for (const bo of item.buyOrders) {
      const qtyToSell = Math.min(remaining, bo.quantity);
      if (qtyToSell > 0) {
        parts.push(`${qtyToSell}x ${bo.priceRaw}`);
      }
      remaining -= qtyToSell;
      if (remaining <= 0) break;
    }
    if (remaining > 0) {
      const lowestPrice = item.buyOrders[item.buyOrders.length - 1];
      parts.push(`${remaining}x ${lowestPrice.priceRaw}`);
    }
    const stackValue = calculateStackValuation(item);
    return `${parts.join(" + ")} = ${formatMoney(stackValue, currency)}`;
  };

  if (!state) {
    return (
      <div className="placeholder">
        <p className="muted">{t(language, "loadingText")}</p>
      </div>
    );
  }

  // Calculate valuations first
  const itemsWithValuations = state.items.map((item) => {
    const totalVal = calculateStackValuation(item);
    return { ...item, totalVal };
  });

  // Filter items
  const filtered = itemsWithValuations.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(filterText.toLowerCase());

    let matchesAvailability = true;
    if (offerAvailability === "available") {
      matchesAvailability = item.buyOrders.length > 0;
    } else if (offerAvailability === "unavailable") {
      matchesAvailability = item.buyOrders.length === 0;
    }

    return matchesSearch && matchesAvailability;
  });

  // Sort items
  filtered.sort((a, b) => {
    if (sortBy === "val-desc") {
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
    } else if (sortBy === "val-asc") {
      const aVal = a.highestBuyOrder;
      const bVal = b.highestBuyOrder;
      const aHas = aVal !== null && aVal !== undefined;
      const bHas = bVal !== null && bVal !== undefined;
      if (aHas && bHas) {
        return aVal - bVal;
      }
      if (aHas) return -1;
      if (bHas) return 1;
      return a.name.localeCompare(b.name);
    } else if (sortBy === "total-desc") {
      if (a.totalVal !== b.totalVal) {
        return b.totalVal - a.totalVal;
      }
      return a.name.localeCompare(b.name);
    } else if (sortBy === "total-asc") {
      if (a.totalVal > 0 && b.totalVal > 0) {
        return a.totalVal - b.totalVal;
      }
      if (a.totalVal > 0) return -1;
      if (b.totalVal > 0) return 1;
      return a.name.localeCompare(b.name);
    } else if (sortBy === "alpha-asc") {
      return a.name.localeCompare(b.name);
    } else if (sortBy === "alpha-desc") {
      return b.name.localeCompare(a.name);
    }
    return 0;
  });

  const totalValuation = itemsWithValuations.reduce((sum, item) => sum + item.totalVal, 0);

  // Calculate top 4 sales across the entire inventory (flattening stack units)
  const allUnitOffers: { name: string; price: number; priceRaw: string }[] = [];
  for (const item of itemsWithValuations) {
    if (item.buyOrders.length === 0 || item.count === 0) continue;
    let remaining = item.count;
    for (const bo of item.buyOrders) {
      const qty = Math.min(remaining, bo.quantity);
      for (let k = 0; k < qty; k++) {
        allUnitOffers.push({
          name: item.name,
          price: bo.price,
          priceRaw: bo.priceRaw,
        });
      }
      remaining -= qty;
      if (remaining <= 0) break;
    }
    // If remaining count > 0, value them at the lowest buy order price
    if (remaining > 0 && item.buyOrders.length > 0) {
      const lowest = item.buyOrders[item.buyOrders.length - 1];
      for (let k = 0; k < remaining; k++) {
        allUnitOffers.push({
          name: item.name,
          price: lowest.price,
          priceRaw: lowest.priceRaw,
        });
      }
    }
  }

  // Sort unit offers by price descending
  allUnitOffers.sort((a, b) => b.price - a.price);

  // Take top 4
  const top4Sales = allUnitOffers.slice(0, 4);
  const top4Total = top4Sales.reduce((sum, sale) => sum + sale.price, 0);

  const isScanning = progress?.running || state.running;
  const pct =
    progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="offers">
      <h1>{language === "pt-BR" ? "Melhores Ofertas de Compra" : "Best Buy Orders"}</h1>
      <p className="muted">
        {language === "pt-BR"
          ? "Analise quais de seus itens negociáveis possuem as maiores ofertas de compra (buy orders) no Mercado Steam. Útil para planejar as vendas sob o limite de 4 anúncios simultâneos por vez (com cooldown de 8h após a venda)."
          : "Analyze which of your tradable items have the highest buy orders on the Steam Market. Useful for planning sales under the limit of 4 active listings at a time (with an 8h cooldown after selling)."}
      </p>

      {/* ── Linha 1: Cards de resumo geral ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "12px",
          marginTop: "16px",
        }}
      >
        <div
          className="stat"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "4px",
            padding: "14px 16px",
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: "10px",
          }}
        >
          <div
            className="stat-value"
            style={{ color: "var(--accent)", fontSize: "22px", fontWeight: "800" }}
          >
            {formatMoney(totalValuation, currency)}
          </div>
          <div
            className="stat-label"
            style={{
              fontSize: "10px",
              fontWeight: "700",
              textTransform: "uppercase",
              color: "var(--muted)",
              letterSpacing: "0.05em",
            }}
          >
            {language === "pt-BR"
              ? "Valor de Liquidação Rápida Total"
              : "Total Quick Liquidation Value"}
          </div>
        </div>

        <div
          className="stat"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "4px",
            padding: "14px 16px",
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: "10px",
          }}
        >
          <div className="stat-value" style={{ fontSize: "22px", fontWeight: "800" }}>
            {state.items.filter((item) => item.buyOrders.length > 0).length}{" "}
            <span style={{ fontSize: "14px", color: "var(--muted)", fontWeight: "600" }}>
              / {state.items.length}
            </span>
          </div>
          <div
            className="stat-label"
            style={{
              fontSize: "10px",
              fontWeight: "700",
              textTransform: "uppercase",
              color: "var(--muted)",
              letterSpacing: "0.05em",
            }}
          >
            {language === "pt-BR" ? "Itens com Oferta de Compra" : "Items with Active Buy Orders"}
          </div>
        </div>
      </div>

      {/* ── Linha 2: Card Top 4 Melhores Vendas ── */}
      <div
        style={{
          marginTop: "12px",
          padding: "16px 18px",
          background: "var(--card)",
          border: "1px solid var(--border)",
          borderRadius: "10px",
          borderLeft: "3px solid var(--accent)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "12px",
          }}
        >
          <span
            style={{
              fontSize: "10px",
              fontWeight: "700",
              textTransform: "uppercase",
              color: "var(--muted)",
              letterSpacing: "0.05em",
            }}
          >
            {language === "pt-BR"
              ? "🏆 Melhores 4 Vendas Possíveis (Slots de Venda)"
              : "🏆 Top 4 Best Possible Sales (Market Slots)"}
          </span>
          <span
            style={{
              color: "var(--accent)",
              fontSize: "13px",
              fontWeight: "800",
              background: "rgba(255,122,26,0.08)",
              padding: "2px 10px",
              borderRadius: "999px",
              border: "1px solid var(--border)",
            }}
          >
            Total: {formatMoney(top4Total, currency)}
          </span>
        </div>

        {top4Sales.length === 0 ? (
          <span className="muted small" style={{ fontSize: "12px", color: "var(--muted)" }}>
            {language === "pt-BR"
              ? "Nenhuma oferta ativa de compra escaneada"
              : "No active buy orders scanned"}
          </span>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px 24px",
            }}
          >
            {top4Sales.map((sale, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "12px",
                  padding: "6px 10px",
                  background: "var(--panel)",
                  border: "1px solid var(--border)",
                  borderRadius: "6px",
                  gap: "8px",
                }}
              >
                <span
                  style={{
                    fontWeight: "600",
                    textOverflow: "ellipsis",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    color: "var(--fg)",
                    flex: 1,
                    minWidth: 0,
                  }}
                  title={sale.name}
                >
                  <span style={{ color: "var(--muted)", marginRight: "4px" }}>{idx + 1}.</span>
                  {sale.name}
                </span>
                <span
                  style={{
                    color: "var(--accent)",
                    fontWeight: "800",
                    flexShrink: 0,
                    fontSize: "13px",
                  }}
                >
                  {sale.priceRaw}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div
        className="market-controls"
        style={{
          display: "flex",
          gap: "10px",
          alignItems: "center",
          flexWrap: "wrap",
          marginTop: "16px",
        }}
      >
        <input
          type="text"
          placeholder={t(language, "searchItemsPlaceholder")}
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          className="search-input"
          style={{
            padding: "8px 12px",
            borderRadius: "6px",
            border: "1px solid var(--border)",
            background: "var(--card)",
            color: "var(--fg)",
            width: "200px",
            outline: "none",
          }}
        />

        <select
          value={offerAvailability}
          onChange={(e) => setOfferAvailability(e.target.value as typeof offerAvailability)}
          className="search-input"
          style={{
            padding: "8px 12px",
            borderRadius: "6px",
            border: "1px solid var(--border)",
            background: "var(--card)",
            color: "var(--fg)",
            outline: "none",
          }}
        >
          <option value="all">{language === "pt-BR" ? "Todos os itens" : "All items"}</option>
          <option value="available">
            {language === "pt-BR" ? "Com ofertas ativas" : "With active buy orders"}
          </option>
          <option value="unavailable">
            {language === "pt-BR" ? "Sem ofertas ativas" : "Without active buy orders"}
          </option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="search-input"
          style={{
            padding: "8px 12px",
            borderRadius: "6px",
            border: "1px solid var(--border)",
            background: "var(--card)",
            color: "var(--fg)",
            outline: "none",
          }}
        >
          <option value="val-desc">
            {language === "pt-BR" ? "Maior p/ Menor (Oferta)" : "Highest to Lowest (Bid)"}
          </option>
          <option value="val-asc">
            {language === "pt-BR" ? "Menor p/ Maior (Oferta)" : "Lowest to Highest (Bid)"}
          </option>
          <option value="total-desc">
            {language === "pt-BR" ? "Maior p/ Menor (Pilha)" : "Highest to Lowest (Stack)"}
          </option>
          <option value="total-asc">
            {language === "pt-BR" ? "Menor p/ Maior (Pilha)" : "Lowest to Highest (Stack)"}
          </option>
          <option value="alpha-asc">{language === "pt-BR" ? "Nome (A-Z)" : "Name (A-Z)"}</option>
          <option value="alpha-desc">{language === "pt-BR" ? "Nome (Z-A)" : "Name (Z-A)"}</option>
        </select>

        {!isScanning ? (
          <>
            <button
              type="button"
              className="btn primary"
              onClick={() => void onScan(false)}
              style={{
                borderRadius: "999px",
                fontWeight: "800",
                color: "#0d0a07",
                padding: "8px 20px",
              }}
            >
              {language === "pt-BR" ? "Escanear ofertas" : "Scan buy orders"}
            </button>
            <button type="button" className="btn" onClick={() => void onScan(true)}>
              {language === "pt-BR" ? "Forçar escanear tudo" : "Force scan all"}
            </button>
          </>
        ) : (
          <button type="button" className="btn danger" onClick={onCancel}>
            {t(language, "btnStopPricing")}
          </button>
        )}
      </div>

      {isScanning && (
        <div className="market-progress" style={{ margin: "16px 0" }}>
          <div
            className="bar"
            style={{
              height: "8px",
              background: "var(--border)",
              borderRadius: "4px",
              overflow: "hidden",
            }}
          >
            <div
              className="bar-fill"
              style={{
                width: `${pct}%`,
                height: "100%",
                background: "var(--accent)",
                transition: "width 0.3s ease",
              }}
            />
          </div>
          <div className="muted small" style={{ marginTop: "4px" }}>
            {progress
              ? language === "pt-BR"
                ? `${progress.done}/${progress.total} - Escaneando: ${progress.current}`
                : `${progress.done}/${progress.total} - Scanning: ${progress.current}`
              : t(language, "starting")}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div
          className="placeholder"
          style={{
            marginTop: "20px",
            padding: "40px",
            border: "1px dashed var(--border)",
            borderRadius: "8px",
            textAlign: "center",
          }}
        >
          <p className="muted">
            {state.items.length === 0
              ? language === "pt-BR"
                ? "Nenhuma oferta escaneada nesta moeda. Inicie o escaneamento acima para buscar as ofertas dos seus itens negociáveis."
                : "No scanned buy orders in this currency. Start the scan above to query the buy orders for your tradable items."
              : language === "pt-BR"
                ? "Nenhum item corresponde ao filtro."
                : "No items match the filter."}
          </p>
        </div>
      ) : (
        <div
          className="offers-list"
          style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "12px" }}
        >
          {filtered.map((item) => (
            <div
              key={item.itemKey}
              className="card"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                padding: "16px",
                background: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: "8px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  flexWrap: "wrap",
                  gap: "8px",
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <h3 style={{ margin: 0, fontSize: "15px", fontWeight: "600" }}>
                      {item.marketHashName ? (
                        <a
                          href={`https://steamcommunity.com/market/listings/3678970/${encodeURIComponent(item.marketHashName)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-accent hover:underline text-inherit no-underline"
                          title={
                            language === "pt-BR" ? "Abrir no Mercado Steam" : "Open on Steam Market"
                          }
                        >
                          {item.name}
                        </a>
                      ) : (
                        item.name
                      )}
                    </h3>
                    <span
                      className={`badge ${item.grade.toLowerCase()}`}
                      style={{
                        fontSize: "10px",
                        padding: "2px 6px",
                        borderRadius: "4px",
                        textTransform: "uppercase",
                        fontWeight: "700",
                      }}
                    >
                      {item.grade}
                    </span>
                    <span className="muted" style={{ fontSize: "12px" }}>
                      {language === "pt-BR" ? `Possui: ${item.count}` : `Owned: ${item.count}`}
                    </span>
                  </div>
                  <div className="muted small" style={{ marginTop: "4px", fontSize: "11px" }}>
                    {item.marketHashName}
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <div style={{ textAlign: "right" }}>
                    <div
                      className="muted"
                      style={{ fontSize: "10px", textTransform: "uppercase", fontWeight: "600" }}
                    >
                      {language === "pt-BR" ? "Melhor Oferta" : "Highest Buy Order"}
                    </div>
                    <div style={{ fontSize: "16px", fontWeight: "700", color: "var(--accent)" }}>
                      {item.highestBuyOrderRaw ?? "—"}
                    </div>
                  </div>
                  <a
                    href={`https://steamcommunity.com/market/listings/3678970/${encodeURIComponent(item.marketHashName)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn small-btn ghost-btn"
                    style={{ textDecoration: "none" }}
                  >
                    ↗ {language === "pt-BR" ? "Mercado" : "Market"}
                  </a>
                </div>
              </div>

              <div style={{ borderTop: "1px solid var(--border)", paddingTop: "8px" }}>
                <div
                  className="muted"
                  style={{ fontSize: "11px", fontWeight: "600", marginBottom: "6px" }}
                >
                  {language === "pt-BR"
                    ? "Maiores Ofertas de Compra (Top 4):"
                    : "Top 4 Highest Buy Orders:"}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {item.buyOrders.length === 0 ? (
                    <span className="muted small">
                      {language === "pt-BR"
                        ? "Sem ofertas de compra ativas"
                        : "No active buy orders"}
                    </span>
                  ) : (
                    item.buyOrders.map((bo, idx) => (
                      <div
                        key={idx}
                        style={{
                          background: "var(--panel)",
                          border: "1px solid var(--border)",
                          borderRadius: "4px",
                          padding: "4px 8px",
                          fontSize: "11px",
                          display: "flex",
                          gap: "6px",
                        }}
                      >
                        <span style={{ fontWeight: "700", color: "var(--fg)" }}>{bo.priceRaw}</span>
                        <span className="muted">x{bo.quantity}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {item.count > 0 && item.buyOrders.length > 0 && (
                <div
                  style={{
                    borderTop: "1px solid var(--border)",
                    paddingTop: "8px",
                    marginTop: "4px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span className="muted" style={{ fontSize: "11px", fontWeight: "600" }}>
                    {language === "pt-BR"
                      ? "Valor total das maiores ofertas:"
                      : "Total value of highest buy orders:"}
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--accent)" }}>
                    {getBreakdownText(item)}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
