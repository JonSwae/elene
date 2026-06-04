// newsService.js — Real RSS news via rss2json + allorigins fallback
// rss2json.com is CORS-enabled, free, no auth needed — works from any browser.
// Fetches: Reuters, Yahoo Finance, Bloomberg, CoinDesk, CoinGecko, Seeking Alpha

const RSS2JSON  = "https://api.rss2json.com/v1/api.json";
const ALLORIGINS = "https://api.allorigins.win/get?url=";

// ─── RSS FEED SOURCES ─────────────────────────────────────────────────────────
const FEEDS = [
  {
    source: "Reuters",
    icon: "🔴", color: "#ff6b35",
    urls: [
      "https://feeds.reuters.com/reuters/businessNews",
      "https://feeds.reuters.com/reuters/technologyNews",
    ],
  },
  {
    source: "Yahoo Finance",
    icon: "🟣", color: "#a855f7",
    urls: [
      "https://finance.yahoo.com/news/rssindex",
      "https://finance.yahoo.com/rss/topfinstories",
    ],
  },
  {
    source: "Bloomberg",
    icon: "⚫", color: "#c8c8c8",
    urls: [
      "https://feeds.bloomberg.com/markets/news.rss",
      "https://feeds.bloomberg.com/technology/news.rss",
    ],
  },
  {
    source: "CoinDesk",
    icon: "🟡", color: "#ffa726",
    urls: [
      "https://www.coindesk.com/arc/outboundfeeds/rss/",
    ],
  },
  {
    source: "CoinGecko",
    icon: "🟢", color: "#00e5a0",
    urls: [
      "https://blog.coingecko.com/rss/",
    ],
  },
  {
    source: "Seeking Alpha",
    icon: "🔵", color: "#0099ff",
    urls: [
      "https://seekingalpha.com/market_currents.xml",
      "https://seekingalpha.com/feed.xml",
    ],
  },
];

// ─── FETCH HELPERS ────────────────────────────────────────────────────────────

// Strategy 1: rss2json.com — converts RSS to JSON with CORS headers
async function fetchViaRss2Json(rssUrl, count = 15) {
  const url = `${RSS2JSON}?rss_url=${encodeURIComponent(rssUrl)}&count=${count}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error("rss2json failed");
  const data = await res.json();
  if (data.status !== "ok" && data.status !== "feed not found") {
    throw new Error(`rss2json status: ${data.status}`);
  }
  return data.items || [];
}

// Strategy 2: allorigins proxy → parse XML ourselves
function parseXML(xmlString) {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlString, "text/xml");
    const items = doc.querySelectorAll("item, entry");
    const results = [];
    items.forEach((el) => {
      const title = el.querySelector("title")?.textContent?.trim() || "";
      const link =
        el.querySelector("link")?.textContent?.trim() ||
        el.querySelector("link")?.getAttribute("href") ||
        "";
      const description =
        el.querySelector("description, summary, content\\:encoded")
          ?.textContent?.replace(/<[^>]+>/g, "")
          ?.trim() || "";
      const pubDate =
        el.querySelector("pubDate, published, updated")?.textContent?.trim() || "";
      if (title) results.push({ title, link, description: description.slice(0, 300), pubDate });
    });
    return results;
  } catch {
    return [];
  }
}

async function fetchViaAllOrigins(rssUrl) {
  const url = `${ALLORIGINS}${encodeURIComponent(rssUrl)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
  if (!res.ok) throw new Error("allorigins failed");
  const json = await res.json();
  if (!json.contents) throw new Error("allorigins empty");
  return parseXML(json.contents);
}

// Strategy 3: direct fetch (some feeds have CORS headers)
async function fetchDirect(rssUrl) {
  const res = await fetch(rssUrl, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error("direct failed");
  const text = await res.text();
  return parseXML(text);
}

// Try all strategies for a single feed URL
async function fetchOneFeed(rssUrl, source, icon, color) {
  let rawItems = [];

  // Try rss2json first (most reliable, handles CORS + XML parsing)
  try {
    const r2jItems = await fetchViaRss2Json(rssUrl);
    rawItems = r2jItems.map((i) => ({
      title:       i.title || "",
      link:        i.link || "",
      description: (i.description || i.content || "").replace(/<[^>]+>/g, "").slice(0, 300),
      pubDate:     i.pubDate ? new Date(i.pubDate) : new Date(),
    }));
  } catch (_) {}

  // Fallback: allorigins proxy
  if (rawItems.length === 0) {
    try {
      const items = await fetchViaAllOrigins(rssUrl);
      rawItems = items.map((i) => ({
        ...i,
        pubDate: i.pubDate ? new Date(i.pubDate) : new Date(),
      }));
    } catch (_) {}
  }

  // Fallback: direct fetch
  if (rawItems.length === 0) {
    try {
      const items = await fetchDirect(rssUrl);
      rawItems = items.map((i) => ({
        ...i,
        pubDate: i.pubDate ? new Date(i.pubDate) : new Date(),
      }));
    } catch (_) {}
  }

  return rawItems
    .filter((i) => i.title && i.title.length > 10)
    .map((i, idx) => ({
      id:          `${source}-${Date.now()}-${idx}`,
      title:       i.title,
      description: i.description || "",
      link:        i.link || "#",
      pubDate:     i.pubDate,
      source,
      icon,
      color,
    }));
}

// ─── MAIN FETCH ───────────────────────────────────────────────────────────────
export async function fetchAllNews() {
  const tasks = FEEDS.flatMap(({ source, icon, color, urls }) =>
    urls.map((url) => fetchOneFeed(url, source, icon, color))
  );

  const settled = await Promise.allSettled(tasks);
  const all = settled
    .filter((r) => r.status === "fulfilled")
    .flatMap((r) => r.value);

  // Deduplicate by title
  const seen = new Set();
  const unique = all.filter((a) => {
    const key = a.title.toLowerCase().slice(0, 60);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return unique.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
}

// ─── ASSET KEYWORD MATCHING ───────────────────────────────────────────────────
export const ASSET_KEYWORDS = {
  // Crypto
  BTC:["bitcoin","btc","satoshi"],
  ETH:["ethereum","eth","ether","vitalik","erc-20","defi protocol"],
  SOL:["solana","sol token"],
  BNB:["binance","bnb","bsc"],
  XRP:["xrp","ripple"],
  ADA:["cardano","ada"],
  DOGE:["dogecoin","doge"],
  AVAX:["avalanche","avax"],
  DOT:["polkadot","dot"],
  LINK:["chainlink","link oracle"],
  UNI:["uniswap","uni"],
  LTC:["litecoin","ltc"],
  NEAR:["near protocol","near"],
  APT:["aptos","apt"],
  ARB:["arbitrum","arb"],
  TON:["toncoin","ton"],
  SUI:["sui network","sui"],
  ICP:["internet computer","icp","dfinity"],
  INJ:["injective","inj"],
  OP:["optimism","op token"],
  ATOM:["cosmos","atom"],
  RENDER:["render network","rndr"],
  FET:["fetch.ai","fet"],
  WLD:["worldcoin","wld"],
  SEI:["sei network","sei"],
  STX:["stacks","stx"],
  MATIC:["polygon","matic"],
  SAND:["sandbox","sand"],
  MANA:["decentraland","mana"],
  AXS:["axie infinity","axs"],
  THETA:["theta network","theta"],
  VET:["vechain","vet"],
  ALGO:["algorand","algo"],
  HBAR:["hedera","hbar"],
  XLM:["stellar","xlm"],
  EGLD:["multiversx","egld","elrond"],
  FTM:["fantom","ftm"],
  ONE:["harmony one","one crypto"],
  ZIL:["zilliqa","zil"],
  ENJ:["enjin","enj"],
  CHZ:["chiliz","chz"],
  BAT:["basic attention token","bat","brave browser"],
  CRV:["curve dao","crv"],
  AAVE:["aave","defi lending"],
  COMP:["compound finance","comp"],
  SNX:["synthetix","snx"],
  MKR:["maker dao","mkr"],
  YFI:["yearn finance","yfi"],
  SUSHI:["sushiswap","sushi"],
  "1INCH":["1inch","dex aggregator"],
  LDO:["lido dao","ldo","liquid staking"],
  RPL:["rocket pool","rpl"],
  GRT:["the graph","grt"],
  OCEAN:["ocean protocol","ocean"],
  NMR:["numeraire","nmr"],
  BAND:["band protocol","band"],
  API3:["api3"],
  QNT:["quant network","qnt"],
  ROSE:["oasis network","rose"],
  KAVA:["kava"],
  CELO:["celo"],
  SKL:["skale","skl"],
  STG:["stargate finance","stg"],
  BLUR:["blur nft","blur marketplace"],
  IMX:["immutable x","imx"],
  DYDX:["dydx"],
  GMX:["gmx"],
  PENDLE:["pendle"],
  JTO:["jito","jto"],
  PYTH:["pyth network","pyth"],
  JUP:["jupiter exchange","jup"],
  WIF:["dogwifhat","wif"],
  BONK:["bonk"],
  PEPE:["pepe coin","pepe"],
  FLOKI:["floki"],
  TURBO:["turbo coin"],
  BOME:["book of meme","bome"],
  MEW:["cat in a dogs world","mew"],
  NOT:["notcoin","not"],
  ZK:["zksync","zk rollup"],
  STRK:["starknet","strk"],
  EIGEN:["eigenlayer","eigen","restaking"],
  ETHFI:["ether.fi","ethfi"],
  REZ:["renzo","rez"],
  BB:["bouncebit","bb"],
  TRX:["tron","trx","justin sun"],
  XMR:["monero","xmr"],
  FIL:["filecoin","fil"],
  KAS:["kaspa","kas"],
  TIA:["celestia","tia"],
  MNT:["mantle","mnt"],
  W:["wormhole bridge","wormhole"],
  BRETT:["brett","base meme"],
  IO:["io.net","ion gpu"],
  ZETA:["zetachain","zeta"],
  // Stocks
  NVDA:["nvidia","nvda","jensen huang","h100","blackwell","gpu chip","ai chip"],
  AAPL:["apple inc","aapl","iphone","tim cook","apple stock","mac"],
  MSFT:["microsoft","msft","azure","satya nadella","copilot","windows"],
  TSLA:["tesla","tsla","elon musk","electric vehicle","ev maker"],
  META:["meta platforms","facebook","instagram","zuckerberg","metaverse","threads"],
  AMZN:["amazon","amzn","aws","andy jassy","prime"],
  GOOGL:["alphabet","google","googl","sundar pichai","gemini ai","youtube"],
  AMD:["amd","advanced micro devices","lisa su","ryzen","epyc"],
  PLTR:["palantir","pltr","karp"],
  SMCI:["super micro","smci","supermicro"],
  MSTR:["microstrategy","mstr","michael saylor","bitcoin treasury"],
  COIN:["coinbase","coinbase stock","brian armstrong"],
  SOFI:["sofi technologies","sofi bank"],
  SHOP:["shopify","shop stock"],
  RKLB:["rocket lab","rklb"],
  IONQ:["ionq","quantum computing","ion trap"],
  CRWD:["crowdstrike","crwd","cybersecurity"],
  SNOW:["snowflake inc","snow stock","data cloud"],
  TSM:["tsmc","taiwan semiconductor","tsm"],
  ARM:["arm holdings","arm chips","softbank arm"],
  HOOD:["robinhood","hood stock"],
  CELH:["celsius holdings","celh"],
  APP:["applovin","app stock","mobile advertising"],
  HIMS:["hims hers","hims stock"],
  AFRM:["affirm","afrm","bnpl"],
  INTC:["intel","intc","intel foundry"],
  QCOM:["qualcomm","qcom","snapdragon"],
  AVGO:["broadcom","avgo"],
  MU:["micron","mu stock","memory chips","dram"],
  ASML:["asml","euv lithography","chip equipment"],
  ORCL:["oracle","orcl","cloud database"],
  CRM:["salesforce","crm","marc benioff"],
  NOW:["servicenow","snow"],
  PANW:["palo alto networks","panw"],
  ZS:["zscaler","zs"],
  NET:["cloudflare","net"],
  DDOG:["datadog","ddog"],
  MDB:["mongodb","mdb"],
  GTLB:["gitlab","gtlb"],
  PATH:["uipath","path"],
  AI:["c3.ai","c3 ai","enterprise ai"],
  BBAI:["bigbear ai","bbai"],
  SOUN:["soundhound","soun","voice ai"],
  RXRX:["recursion pharma","rxrx"],
  MARA:["marathon digital","mara","bitcoin mining"],
  RIOT:["riot platforms","riot"],
  HUT:["hut 8","hut mining"],
  CLSK:["cleanspark","clsk"],
  IREN:["iris energy","iren"],
  CORZ:["core scientific","corz"],
  IBIT:["ishares bitcoin","ibit","bitcoin etf"],
  BABA:["alibaba","baba","china tech"],
  NIO:["nio ev","nio inc"],
  XPEV:["xpeng","xpev"],
  LI:["li auto","li motor"],
  RIVN:["rivian","rivn"],
  LCID:["lucid motors","lcid"],
  F:["ford motor","ford ev","ford stock"],
  GM:["general motors","gm stock"],
  NFLX:["netflix","nflx","streaming"],
  DIS:["disney","dis","disney+","espn"],
  SPOT:["spotify","spot stock"],
  UBER:["uber","rideshare"],
  LYFT:["lyft"],
  ABNB:["airbnb","abnb"],
  DASH:["doordash","dash"],
  SQ:["block inc","square","jack dorsey"],
  PYPL:["paypal","pypl"],
  V:["visa","visa card","visa stock"],
  MA:["mastercard","ma stock"],
  JPM:["jpmorgan","jpm","jamie dimon"],
  GS:["goldman sachs","gs stock"],
  MS:["morgan stanley","ms stock"],
  BRKB:["berkshire hathaway","buffett","warren buffett"],
  LLY:["eli lilly","lly","ozempic","glp-1","weight loss drug"],
  MRNA:["moderna","mrna"],
  PFE:["pfizer","pfe"],
  // Metals & Commodities
  GLD:["gold etf","gld","gold price","gold rally","precious metals"],
  IAU:["ishares gold","iau","gold trust"],
  GDX:["gold miners","gdx","mining stocks","gold miner"],
  GDXJ:["junior gold miners","gdxj"],
  SLV:["silver etf","slv","silver price"],
  SIVR:["silver trust","sivr"],
  PPLT:["platinum etf","pplt","platinum price"],
  PALL:["palladium etf","pall","palladium price"],
  CPER:["copper etf","cper","copper price","copper demand"],
  DBB:["base metals","dbb"],
  DBA:["agriculture etf","dba","agricultural commodities"],
  DBC:["commodity etf","dbc","commodities"],
  USO:["oil etf","uso","crude oil price","wti oil","brent crude"],
  UNG:["natural gas etf","ung","natural gas price"],
  WEAT:["wheat etf","weat","wheat price","wheat futures"],
  CORN:["corn etf","corn price","corn futures"],
  SOYB:["soybean etf","soyb","soybean price"],
  JJC:["copper futures","jjc"],
  JJN:["nickel etf","jjn","nickel price"],
  BAL:["cotton etf","bal","cotton price"],
};

// ─── SENTIMENT ANALYSIS ───────────────────────────────────────────────────────
const POS = ["surge","rally","bull","gain","soar","jump","record","high","growth",
  "beat","strong","bullish","partnership","launch","approval","profit","upgrade",
  "buy","accumulate","breakout","momentum","rise","outperform","boom","milestone",
  "adoption","institutional","breakthrough","all-time high","positive","recovery",
  "rebound","expansion","optimistic","earnings beat","upside","opportunity"];

const NEG = ["crash","drop","fall","decline","bear","loss","sell","plunge","regulation",
  "ban","hack","exploit","risk","warning","downgrade","fraud","lawsuit","fine",
  "investigation","collapse","fear","concern","short","overvalued","bubble","dump",
  "bearish","underperform","restrict","sue","penalty","bankruptcy","default",
  "recession","inflation","rate hike","selloff","panic","correction","miss","weak"];

export function scoreSentiment(text) {
  const lower = (text || "").toLowerCase();
  let score = 0;
  POS.forEach((w) => { if (lower.includes(w)) score += 1; });
  NEG.forEach((w) => { if (lower.includes(w)) score -= 1; });
  if (score > 0) return { label: "Positive", color: "#00e5a0", bg: "rgba(0,229,160,.14)", score };
  if (score < 0) return { label: "Negative", color: "#ff4560", bg: "rgba(255,69,96,.14)", score };
  return { label: "Neutral", color: "#7a8399", bg: "rgba(122,131,153,.12)", score };
}

export function matchAssetsToNews(text) {
  const lower = (text || "").toLowerCase();
  const matched = [];
  for (const [sym, keywords] of Object.entries(ASSET_KEYWORDS)) {
    if (keywords.some((kw) => lower.includes(kw.toLowerCase()))) {
      matched.push(sym);
    }
  }
  return [...new Set(matched)];
}

export function runNewsAnalysis(articles, symbols) {
  const result = {};
  symbols.forEach((s) => { result[s] = { score: 0, count: 0, headlines: [] }; });
  articles.forEach((article) => {
    const text = `${article.title} ${article.description}`;
    const matched = matchAssetsToNews(text);
    const sent = scoreSentiment(text);
    matched.forEach((sym) => {
      if (!result[sym]) result[sym] = { score: 0, count: 0, headlines: [] };
      result[sym].score += sent.score;
      result[sym].count += 1;
      if (result[sym].headlines.length < 6) {
        result[sym].headlines.push({ ...article, sentiment: sent });
      }
    });
  });
  return result;
}
