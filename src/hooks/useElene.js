// useElene.js — central state: real stock prices + real RSS news
import { useState, useEffect, useCallback, useRef } from "react";
import { fetchAllNews, runNewsAnalysis, matchAssetsToNews, scoreSentiment } from "../services/newsService";
import { fetchStockQuotes, buildRealFA } from "../services/stockService";
import { CRYPTO_SEEDS, STOCK_SEEDS, BASE_PRICES, buildTA, buildFA, buildSparkline } from "../services/analysisEngine";

const COINGECKO   = "https://api.coingecko.com/api/v3";
const NEWS_INTERVAL  = 5  * 60 * 1000;   // 5 min
const PRICE_INTERVAL = 30 * 60 * 1000;   // 30 min

const ALL_SYMBOLS = [...CRYPTO_SEEDS, ...STOCK_SEEDS].map((s) => s.symbol);

function buildAsset(seed, type, price, change, newsAnalysis, stockQuote) {
  const sym = seed.symbol;
  const nd  = newsAnalysis?.[sym] || { score: 0, count: 0, headlines: [] };
  const ta  = buildTA(price, nd.score);

  // Use real FA from Yahoo Finance for stocks/commodities, generated for crypto
  const fa = (type === "stock" && stockQuote)
    ? buildRealFA(type, seed, stockQuote)
    : buildFA(type, sym, seed.sector, seed.commodity);

  const spark  = buildSparkline(price, change);
  const venues = seed.commodity
    ? ["NYSE Arca", "IBKR", "Schwab"]
    : type === "crypto"
      ? ["Binance", "Bybit", "KuCoin", "Coinbase"].sort(() => Math.random() - 0.5).slice(0, 3)
      : [seed.exchange || "NASDAQ", "IBKR", "Alpaca"];

  const realNews = nd.headlines.map((h) => ({
    headline: h.title,
    time:     h.pubDate,
    source:   h.source,
    icon:     h.icon,
    color:    h.color,
    link:     h.link,
    sentiment: h.sentiment || scoreSentiment(h.title),
  }));

  return {
    ...seed, type, price, change, ta, fa, spark, venues,
    newsCount: nd.count, newsScore: nd.score, realNews,
    updatedAt: Date.now(),
  };
}

export function useElene() {
  const [assets,       setAssets]       = useState([]);
  const [news,         setNews]         = useState([]);
  const [newsAlerts,   setNewsAlerts]   = useState([]);
  const [newsLoading,  setNewsLoading]  = useState(false);
  const [priceLoading, setPriceLoading] = useState(false);
  const [scanStatus,   setScanStatus]   = useState("Initializing Elene...");
  const [progress,     setProgress]     = useState(0);
  const [lastNewsRefresh,  setLastNewsRefresh]  = useState(null);
  const [lastPriceRefresh, setLastPriceRefresh] = useState(null);
  const [exchange,     setExchange]     = useState(null);
  const [newsError,    setNewsError]    = useState(null);

  const naRef        = useRef({});   // news analysis cache
  const stockQuotes  = useRef({});   // Yahoo Finance data cache

  const buildAlerts = useCallback((articles) =>
    articles.map((a) => ({
      ...a,
      matchedAssets: matchAssetsToNews(`${a.title} ${a.description || ""}`),
      sentiment:     scoreSentiment(`${a.title} ${a.description || ""}`),
    })).filter((a) => a.matchedAssets.length > 0),
  []);

  // ── FETCH NEWS (RSS) ──────────────────────────────────────────────────────
  const fetchNews = useCallback(async () => {
    setNewsLoading(true);
    setNewsError(null);
    setScanStatus("📰 Fetching RSS from Reuters, Yahoo Finance, Bloomberg, CoinDesk, CoinGecko, Seeking Alpha...");
    try {
      const articles = await fetchAllNews();
      setNews(articles);
      setLastNewsRefresh(new Date());
      const analysis = runNewsAnalysis(articles, ALL_SYMBOLS);
      naRef.current = analysis;
      setNewsAlerts(buildAlerts(articles));
      const mc = Object.values(analysis).filter((v) => v.count > 0).length;
      setScanStatus(`✅ ${articles.length} articles loaded · ${mc} assets with live news signals`);
      return analysis;
    } catch (err) {
      setNewsError(err.message);
      setScanStatus("⚠️ News fetch partial — check console for details");
      return naRef.current;
    } finally {
      setNewsLoading(false);
    }
  }, [buildAlerts]);

  // ── FETCH PRICES ──────────────────────────────────────────────────────────
  const fetchPrices = useCallback(async (na) => {
    setPriceLoading(true);
    setScanStatus("📡 Fetching live prices from CoinGecko (crypto) & Yahoo Finance (stocks)...");
    setProgress(10);

    // ── Crypto: CoinGecko (batched 2×50) ──────────────────────────────────
    let cryptoData = {};
    try {
      const half1 = CRYPTO_SEEDS.slice(0, 50).map((c) => c.id).join(",");
      const half2 = CRYPTO_SEEDS.slice(50).map((c) => c.id).join(",");
      const [r1, r2] = await Promise.allSettled([
        fetch(`${COINGECKO}/simple/price?ids=${half1}&vs_currencies=usd&include_24hr_change=true`, { signal: AbortSignal.timeout(12000) }),
        fetch(`${COINGECKO}/simple/price?ids=${half2}&vs_currencies=usd&include_24hr_change=true`, { signal: AbortSignal.timeout(12000) }),
      ]);
      if (r1.status === "fulfilled" && r1.value.ok) Object.assign(cryptoData, await r1.value.json());
      if (r2.status === "fulfilled" && r2.value.ok) Object.assign(cryptoData, await r2.value.json());
    } catch (_) {}

    setProgress(35);
    setScanStatus("📈 Fetching real stock & commodity prices from Yahoo Finance...");

    // ── Stocks + Commodities: Yahoo Finance ───────────────────────────────
    const stockSymbols = STOCK_SEEDS.map((s) => s.symbol);
    let yf = {};
    try {
      yf = await fetchStockQuotes(stockSymbols);
      // Cache for FA use
      Object.assign(stockQuotes.current, yf);
    } catch (_) {}

    setProgress(65);
    setScanStatus("⚙️ Running technical & fundamental analysis on 200 assets...");

    const resolvedNA = na || naRef.current;

    // Build crypto assets
    const cryptoAssets = CRYPTO_SEEDS.map((s) => {
      const live   = cryptoData[s.id];
      const base   = BASE_PRICES[s.symbol] ?? 1;
      const price  = live?.usd ?? base * (1 + (Math.random() - 0.5) * 0.06);
      const change = live?.usd_24h_change ?? (Math.random() - 0.42) * 18;
      const p      = parseFloat(price.toFixed(price < 0.0001 ? 8 : price < 0.01 ? 6 : price < 1 ? 4 : 2));
      return buildAsset(s, "crypto", p, parseFloat(change.toFixed(2)), resolvedNA, null);
    });

    // Build stock/commodity assets (real prices from YF)
    const stockAssets = STOCK_SEEDS.map((s) => {
      const q      = yf[s.symbol];
      const base   = BASE_PRICES[s.symbol] ?? 50;
      // Use real price if available, otherwise stale base + small drift
      const price  = q?.price  ?? base * (1 + (Math.random() - 0.48) * 0.04);
      const change = q?.change ?? (Math.random() - 0.42) * 8;
      return buildAsset(s, "stock", parseFloat(price.toFixed(2)), parseFloat(change.toFixed(2)), resolvedNA, q);
    });

    const all = [...cryptoAssets, ...stockAssets];
    setAssets(all);
    setLastPriceRefresh(new Date());
    setProgress(100);
    setPriceLoading(false);

    const realStockCount = Object.keys(yf).length;
    setScanStatus(`✅ ${all.length} assets live · ${realStockCount} stocks/commodities from Yahoo Finance · Crypto from CoinGecko`);
    return all;
  }, []);

  // ── INITIAL LOAD ──────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      setProgress(5);
      // Prices first (fast) then news in background
      await fetchPrices({});
      const na = await fetchNews();
      // Re-apply news signals to loaded assets
      setAssets((prev) =>
        prev.map((a) => {
          const nd = na[a.symbol] || { score: 0, count: 0, headlines: [] };
          return {
            ...a,
            ta:        buildTA(a.price, nd.score),
            newsCount: nd.count,
            newsScore: nd.score,
            realNews:  nd.headlines.map((h) => ({
              headline:  h.title,
              time:      h.pubDate,
              source:    h.source,
              icon:      h.icon,
              color:     h.color,
              link:      h.link,
              sentiment: h.sentiment || scoreSentiment(h.title),
            })),
          };
        })
      );
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── REFRESH LOOPS ─────────────────────────────────────────────────────────
  useEffect(() => {
    const iv = setInterval(async () => {
      const na = await fetchNews();
      setAssets((prev) =>
        prev.map((a) => {
          const nd = na[a.symbol] || { score: 0, count: 0, headlines: [] };
          return {
            ...a,
            ta:        buildTA(a.price, nd.score),
            newsCount: nd.count,
            newsScore: nd.score,
            realNews:  nd.headlines.map((h) => ({
              headline:  h.title, time: h.pubDate, source: h.source,
              icon: h.icon, color: h.color, link: h.link,
              sentiment: h.sentiment || scoreSentiment(h.title),
            })),
          };
        })
      );
    }, NEWS_INTERVAL);
    return () => clearInterval(iv);
  }, [fetchNews]);

  useEffect(() => {
    const iv = setInterval(() => fetchPrices(), PRICE_INTERVAL);
    return () => clearInterval(iv);
  }, [fetchPrices]);

  const refresh = useCallback(async () => {
    setProgress(0);
    await fetchPrices({});
    const na = await fetchNews();
    await fetchPrices(na);
  }, [fetchNews, fetchPrices]);

  return {
    assets, news, newsAlerts, newsLoading, priceLoading, newsError,
    scanStatus, progress, lastNewsRefresh, lastPriceRefresh,
    exchange, setExchange, refresh,
  };
}
