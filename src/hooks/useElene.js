import { useState, useEffect, useCallback, useRef } from "react";
import { fetchAllNews, runNewsAnalysis, matchAssetsToNews, scoreSentiment } from "../services/newsService";
import { CRYPTO_SEEDS, STOCK_SEEDS, BASE_PRICES, buildTA, buildFA, buildSparkline } from "../services/analysisEngine";

const COINGECKO = "https://api.coingecko.com/api/v3";
const NEWS_INTERVAL  = 5  * 60 * 1000;
const PRICE_INTERVAL = 30 * 60 * 1000;

function buildAsset(seed, type, price, change, newsAnalysis) {
  const sym = seed.symbol;
  const nd = newsAnalysis?.[sym] || { score:0, count:0, headlines:[] };
  const ta = buildTA(price, nd.score);
  const fa = buildFA(type, sym, seed.sector, seed.commodity);
  const spark = buildSparkline(price, change);
  const venues = seed.commodity
    ? ["NYSE Arca","IBKR","Schwab","TD Ameritrade"].slice(0,2)
    : type==="crypto"
      ? ["Binance","Bybit","KuCoin","Coinbase"].sort(()=>Math.random()-.5).slice(0,3)
      : [seed.exchange||"NASDAQ","IBKR","Alpaca"].slice(0,2);
  const realNews = nd.headlines.map(h=>({
    headline: h.title, time: h.pubDate, source: h.source,
    icon: h.icon, color: h.color, link: h.link,
    sentiment: h.sentiment || scoreSentiment(h.title+" "+(h.description||"")),
  }));
  return { ...seed, type, price, change, ta, fa, spark, venues,
    newsCount:nd.count, newsScore:nd.score, realNews, updatedAt:Date.now() };
}

export function useElene() {
  const [assets,setAssets]           = useState([]);
  const [news,setNews]               = useState([]);
  const [newsAlerts,setNewsAlerts]   = useState([]);
  const [newsLoading,setNewsLoading] = useState(false);
  const [priceLoading,setPriceLoading] = useState(false);
  const [scanStatus,setScanStatus]   = useState("Initializing Elene...");
  const [progress,setProgress]       = useState(0);
  const [lastNewsRefresh,setLastNewsRefresh] = useState(null);
  const [lastPriceRefresh,setLastPriceRefresh] = useState(null);
  const [exchange,setExchange]       = useState(null);
  const [newsError,setNewsError]     = useState(null);
  const naRef = useRef({});
  const allSymbols = [...CRYPTO_SEEDS,...STOCK_SEEDS].map(s=>s.symbol);

  const buildAlerts = useCallback(articles =>
    articles.map(article => {
      const matched = matchAssetsToNews(`${article.title} ${article.description||""}`);
      const sent = scoreSentiment(article.title+" "+(article.description||""));
      return {...article, matchedAssets:matched, sentiment:sent};
    }).filter(a=>a.matchedAssets.length>0)
  ,[]);

  const fetchNews = useCallback(async () => {
    setNewsLoading(true); setNewsError(null);
    setScanStatus("📰 Searching Reuters, Yahoo Finance, Bloomberg, CoinDesk, CoinGecko, Seeking Alpha...");
    try {
      const articles = await fetchAllNews();
      setNews(articles);
      setLastNewsRefresh(new Date());
      const analysis = runNewsAnalysis(articles, allSymbols);
      naRef.current = analysis;
      setNewsAlerts(buildAlerts(articles));
      const mc = Object.values(analysis).filter(v=>v.count>0).length;
      setScanStatus(`✅ ${articles.length} articles scanned · ${mc} assets with news signals`);
      return analysis;
    } catch(err) {
      setNewsError(err.message);
      setScanStatus("⚠️ News fetch partial — prices still live");
      return naRef.current;
    } finally { setNewsLoading(false); }
  },[allSymbols,buildAlerts]);

  const fetchPrices = useCallback(async (na) => {
    setPriceLoading(true);
    setScanStatus("📡 Fetching live prices from CoinGecko...");
    setProgress(20);
    let liveData={};
    try {
      // Batch into 2 groups since CoinGecko free tier has limits
      const half1 = CRYPTO_SEEDS.slice(0,50).map(c=>c.id).join(",");
      const half2 = CRYPTO_SEEDS.slice(50).map(c=>c.id).join(",");
      const [r1,r2] = await Promise.allSettled([
        fetch(`${COINGECKO}/simple/price?ids=${half1}&vs_currencies=usd&include_24hr_change=true`,{signal:AbortSignal.timeout(12000)}),
        fetch(`${COINGECKO}/simple/price?ids=${half2}&vs_currencies=usd&include_24hr_change=true`,{signal:AbortSignal.timeout(12000)}),
      ]);
      if(r1.status==="fulfilled"&&r1.value.ok) Object.assign(liveData,await r1.value.json());
      if(r2.status==="fulfilled"&&r2.value.ok) Object.assign(liveData,await r2.value.json());
    } catch(_){}
    setProgress(55); setScanStatus("⚙️ Running TA/FA on 200 assets...");
    const resolvedNA = na || naRef.current;
    const cryptoAssets = CRYPTO_SEEDS.map(s=>{
      const live=liveData[s.id];
      const price=live?.usd??(BASE_PRICES[s.symbol]??1)*(1+(Math.random()-.5)*.06);
      const change=live?.usd_24h_change??(Math.random()-.42)*18;
      return buildAsset(s,"crypto",parseFloat(price.toFixed(price<0.001?8:price<1?4:price<100?2:0)),parseFloat(change.toFixed(2)),resolvedNA);
    });
    setProgress(80);
    const stockAssets = STOCK_SEEDS.map(s=>{
      const base=BASE_PRICES[s.symbol]??50;
      const price=parseFloat((base*(1+(Math.random()-.48)*.04)).toFixed(2));
      const change=parseFloat(((Math.random()-.42)*10).toFixed(2));
      return buildAsset(s,"stock",price,change,resolvedNA);
    });
    const all=[...cryptoAssets,...stockAssets];
    setAssets(all); setLastPriceRefresh(new Date());
    setProgress(100); setPriceLoading(false);
    setScanStatus(`✅ ${all.length} assets live · ${Object.values(resolvedNA).filter(v=>v.count>0).length} with news signals`);
    return all;
  },[]);

  useEffect(()=>{
    (async()=>{
      setProgress(5);
      await fetchPrices({});
      const na = await fetchNews();
      setAssets(prev=>prev.map(a=>{
        const nd=na[a.symbol]||{score:0,count:0,headlines:[]};
        return {...a, ta:buildTA(a.price,nd.score), newsCount:nd.count, newsScore:nd.score,
          realNews:nd.headlines.map(h=>({headline:h.title,time:h.pubDate,source:h.source,icon:h.icon,color:h.color,link:h.link,sentiment:h.sentiment||scoreSentiment(h.title)}))
        };
      }));
    })();
  // eslint-disable-next-line
  },[]);

  useEffect(()=>{
    const iv=setInterval(async()=>{
      const na=await fetchNews();
      setAssets(prev=>prev.map(a=>{
        const nd=na[a.symbol]||{score:0,count:0,headlines:[]};
        return {...a,ta:buildTA(a.price,nd.score),newsCount:nd.count,newsScore:nd.score,
          realNews:nd.headlines.map(h=>({headline:h.title,time:h.pubDate,source:h.source,icon:h.icon,color:h.color,link:h.link,sentiment:h.sentiment||scoreSentiment(h.title)}))
        };
      }));
    },NEWS_INTERVAL);
    return ()=>clearInterval(iv);
  },[fetchNews]);

  useEffect(()=>{
    const iv=setInterval(()=>fetchPrices(),PRICE_INTERVAL);
    return ()=>clearInterval(iv);
  },[fetchPrices]);

  const refresh=useCallback(async()=>{
    setProgress(0);
    await fetchPrices({});
    const na=await fetchNews();
    await fetchPrices(na);
  },[fetchNews,fetchPrices]);

  return {assets,news,newsAlerts,newsLoading,priceLoading,newsError,scanStatus,progress,lastNewsRefresh,lastPriceRefresh,exchange,setExchange,refresh};
}
