// stockService.js — Real-time stock prices via Yahoo Finance v8
// Works from any browser. Sandbox blocks it but deployed app / localhost works fine.

const YF_QUOTE = "https://query1.finance.yahoo.com/v8/finance/quote";

// CORS proxy fallbacks — tried in order if direct fails
const PROXIES = [
  (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
  (url) => `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`,
  (url) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
];

// Fields we want from Yahoo Finance
const FIELDS = [
  "regularMarketPrice",
  "regularMarketChangePercent",
  "regularMarketChange",
  "regularMarketVolume",
  "regularMarketDayHigh",
  "regularMarketDayLow",
  "fiftyTwoWeekHigh",
  "fiftyTwoWeekLow",
  "marketCap",
  "trailingPE",
  "forwardPE",
  "epsTrailingTwelveMonths",
  "dividendYield",
  "shortName",
  "longName",
  "currency",
].join(",");

async function fetchRaw(url) {
  // 1. Try direct — works on deployed apps (CORS headers present on YF v8)
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(7000),
    });
    if (res.ok) return { data: await res.json(), via: "direct" };
  } catch (_) {}

  // 2. Try each proxy
  for (const proxy of PROXIES) {
    try {
      const res = await fetch(proxy(url), { signal: AbortSignal.timeout(9000) });
      if (!res.ok) continue;
      const raw = await res.json();
      // allorigins wraps in { contents: "..." }
      const data = raw?.contents ? JSON.parse(raw.contents) : raw;
      return { data, via: "proxy" };
    } catch (_) {}
  }
  return null;
}

// Parse Yahoo Finance quote response into a clean map
function parseQuotes(data) {
  const result = {};
  const quotes = data?.quoteResponse?.result || [];
  for (const q of quotes) {
    if (!q.symbol) continue;
    result[q.symbol] = {
      price:    q.regularMarketPrice    ?? null,
      change:   q.regularMarketChangePercent ?? null,
      changeAbs: q.regularMarketChange  ?? null,
      volume:   q.regularMarketVolume   ?? null,
      dayHigh:  q.regularMarketDayHigh  ?? null,
      dayLow:   q.regularMarketDayLow   ?? null,
      high52w:  q.fiftyTwoWeekHigh      ?? null,
      low52w:   q.fiftyTwoWeekLow       ?? null,
      marketCap: q.marketCap            ?? null,
      pe:       q.trailingPE            ?? null,
      forwardPE: q.forwardPE            ?? null,
      eps:      q.epsTrailingTwelveMonths ?? null,
      divYield: q.dividendYield         ?? null,
      name:     q.shortName || q.longName || q.symbol,
      currency: q.currency || "USD",
    };
  }
  return result;
}

// Fetch quotes for up to 100 symbols, batched at 40 per request
export async function fetchStockQuotes(symbols) {
  const BATCH = 40;
  const batches = [];
  for (let i = 0; i < symbols.length; i += BATCH) {
    batches.push(symbols.slice(i, i + BATCH));
  }

  const allResults = {};
  const errors = [];

  await Promise.allSettled(
    batches.map(async (batch) => {
      const url = `${YF_QUOTE}?symbols=${batch.join(",")}&fields=${FIELDS}&lang=en-US&region=US`;
      const res = await fetchRaw(url);
      if (res?.data) {
        Object.assign(allResults, parseQuotes(res.data));
      } else {
        errors.push(batch);
      }
    })
  );

  if (errors.length > 0) {
    console.warn("[Elene] Stock fetch failed for symbols:", errors.flat().join(", "));
  }

  return allResults;
}

// Format market cap for display
export function fmtMarketCap(cap) {
  if (!cap) return "N/A";
  if (cap >= 1e12) return "$" + (cap / 1e12).toFixed(2) + "T";
  if (cap >= 1e9)  return "$" + (cap / 1e9).toFixed(1) + "B";
  if (cap >= 1e6)  return "$" + (cap / 1e6).toFixed(0) + "M";
  return "$" + cap.toLocaleString();
}

// Build real FA object from live Yahoo data
export function buildRealFA(type, seed, liveData) {
  const d = liveData || {};
  if (type === "crypto") return null; // crypto FA stays generated
  
  const isCommodity = seed.commodity;
  if (isCommodity) {
    return {
      "Asset Class":    "Commodity ETF / Fund",
      "Sector":         seed.sector || "Commodities",
      "Market Cap/AUM": fmtMarketCap(d.marketCap),
      "52W High":       d.high52w ? "$" + d.high52w.toFixed(2) : "N/A",
      "52W Low":        d.low52w  ? "$" + d.low52w.toFixed(2)  : "N/A",
      "Day Range":      d.dayHigh ? `$${d.dayLow?.toFixed(2)} – $${d.dayHigh?.toFixed(2)}` : "N/A",
      "Volume":         d.volume  ? d.volume.toLocaleString() : "N/A",
      "Currency":       d.currency || "USD",
      "Exchange":       seed.exchange || "NYSE",
    };
  }
  return {
    "Market Cap":          fmtMarketCap(d.marketCap),
    "P/E Ratio (TTM)":     d.pe ? d.pe.toFixed(1) + "x" : "N/A",
    "Forward P/E":         d.forwardPE ? d.forwardPE.toFixed(1) + "x" : "N/A",
    "EPS (TTM)":           d.eps ? "$" + d.eps.toFixed(2) : "N/A",
    "Dividend Yield":      d.divYield ? (d.divYield * 100).toFixed(2) + "%" : "None",
    "52W High":            d.high52w ? "$" + d.high52w.toFixed(2) : "N/A",
    "52W Low":             d.low52w  ? "$" + d.low52w.toFixed(2)  : "N/A",
    "Day Range":           d.dayHigh ? `$${d.dayLow?.toFixed(2)} – $${d.dayHigh?.toFixed(2)}` : "N/A",
    "Volume":              d.volume  ? d.volume.toLocaleString() : "N/A",
    "Sector":              seed.sector || "Technology",
    "Exchange":            seed.exchange || "NASDAQ",
  };
}
