// newsService.js — AI-powered news engine using Anthropic API + web_search
// Fetches REAL news from Reuters, Yahoo Finance, Bloomberg, CoinDesk, CoinGecko
// CORS-free because it goes through the Anthropic API, not direct browser RSS calls

const ANTHROPIC_API = "https://api.anthropic.com/v1/messages";

export const ASSET_KEYWORDS = {
  BTC: ["bitcoin","btc","satoshi","crypto"],
  ETH: ["ethereum","eth","ether","vitalik","erc-20","defi"],
  SOL: ["solana","sol"],
  BNB: ["binance","bnb","bsc"],
  XRP: ["xrp","ripple"],
  ADA: ["cardano","ada"],
  DOGE: ["dogecoin","doge","meme coin"],
  AVAX: ["avalanche","avax"],
  DOT: ["polkadot","dot"],
  LINK: ["chainlink","link oracle"],
  UNI: ["uniswap","uni"],
  LTC: ["litecoin","ltc"],
  NEAR: ["near protocol","near"],
  APT: ["aptos","apt"],
  ARB: ["arbitrum","arb"],
  TON: ["toncoin","ton","telegram coin"],
  SUI: ["sui network","sui"],
  ICP: ["internet computer","icp","dfinity"],
  INJ: ["injective","inj"],
  OP: ["optimism"," op token"],
  ATOM: ["cosmos","atom"],
  RENDER: ["render network","rndr","render token"],
  FET: ["fetch.ai","fet"],
  WLD: ["worldcoin","wld"],
  SEI: ["sei network","sei"],
  NVDA: ["nvidia","nvda","jensen huang","h100","blackwell","gpu chip"],
  AAPL: ["apple inc","aapl","iphone","tim cook","apple stock"],
  MSFT: ["microsoft","msft","azure","satya nadella","copilot ai"],
  TSLA: ["tesla","tsla","elon musk","electric vehicle","ev market"],
  META: ["meta platforms","facebook","instagram","zuckerberg","metaverse"],
  AMZN: ["amazon","amzn","aws cloud","andy jassy"],
  GOOGL: ["alphabet","google","googl","sundar pichai","gemini ai"],
  AMD: ["amd","advanced micro devices","lisa su","ryzen"],
  PLTR: ["palantir","pltr","peter thiel","karp"],
  SMCI: ["super micro","smci","supermicro"],
  MSTR: ["microstrategy","mstr","michael saylor"],
  COIN: ["coinbase","coin stock","brian armstrong"],
  SOFI: ["sofi technologies","sofi bank"],
  SHOP: ["shopify","shop stock"],
  RKLB: ["rocket lab","rklb"],
  IONQ: ["ionq","quantum computing","ion trap"],
  CRWD: ["crowdstrike","crwd","cybersecurity"],
  SNOW: ["snowflake inc","snow stock","data cloud"],
  TSM: ["tsmc","taiwan semiconductor","tsm stock"],
  ARM: ["arm holdings","softbank arm","arm chips"],
  HOOD: ["robinhood","hood stock"],
  CELH: ["celsius holdings","celh"],
  APP: ["applovin","app stock","mobile advertising ai"],
  HIMS: ["hims hers","hims stock","telehealth"],
  AFRM: ["affirm","afrm","buy now pay later"],
};

const POSITIVE_WORDS = ["surge","rally","bull","gain","soar","jump","record","high","growth","beat","strong","bullish","partnership","launch","approval","profit","upgrade","buy","accumulate","breakout","momentum","rise","outperform","boom","milestone","adoption","institutional","breakthrough","all-time"];
const NEGATIVE_WORDS = ["crash","drop","fall","decline","bear","loss","sell","plunge","regulation","ban","hack","exploit","risk","warning","downgrade","fraud","lawsuit","fine","investigation","collapse","fear","concern","short","overvalued","bubble","dump","bearish","underperform","restrict","sue","penalty"];

export function scoreSentiment(text) {
  const lower = (text || "").toLowerCase();
  let score = 0;
  POSITIVE_WORDS.forEach(w => { if (lower.includes(w)) score += 1; });
  NEGATIVE_WORDS.forEach(w => { if (lower.includes(w)) score -= 1; });
  if (score > 0) return { label: "Positive", color: "#00e5a0", bg: "rgba(0,229,160,.14)", score };
  if (score < 0) return { label: "Negative", color: "#ff4560", bg: "rgba(255,69,96,.14)", score };
  return { label: "Neutral", color: "#7a8399", bg: "rgba(122,131,153,.12)", score };
}

export function matchAssetsToNews(text) {
  const lower = (text || "").toLowerCase();
  const matched = [];
  for (const [symbol, keywords] of Object.entries(ASSET_KEYWORDS)) {
    if (keywords.some(kw => lower.includes(kw.toLowerCase()))) {
      matched.push(symbol);
    }
  }
  return [...new Set(matched)];
}

// Fetch news for a specific source using Anthropic web_search
async function fetchNewsForSource(sourceName, searchQuery, icon, color) {
  try {
    const response = await fetch(ANTHROPIC_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1500,
        tools: [{ type: "web_search_20250305", name: "web_search" }],
        messages: [{
          role: "user",
          content: `Search ${sourceName} for the latest financial and market news. Query: "${searchQuery}". 
Return ONLY a JSON array of up to 8 articles, no markdown, no explanation. Each item must have exactly these fields:
{"title": "headline text", "url": "article url", "summary": "1-2 sentence summary", "publishedAt": "ISO date or relative like '2h ago'"}`
        }]
      })
    });

    if (!response.ok) return [];
    const data = await response.json();

    // Extract text from response (may come after tool_use blocks)
    const textBlock = data.content?.find(b => b.type === "text");
    if (!textBlock?.text) return [];

    // Parse JSON — strip any markdown fences
    let raw = textBlock.text.trim();
    raw = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/,"").trim();
    // Find the JSON array
    const start = raw.indexOf("[");
    const end = raw.lastIndexOf("]");
    if (start === -1 || end === -1) return [];
    const parsed = JSON.parse(raw.slice(start, end + 1));

    return parsed.map((item, i) => ({
      id: `${sourceName}-${Date.now()}-${i}`,
      title: item.title || "",
      description: item.summary || "",
      link: item.url || "#",
      pubDate: item.publishedAt ? new Date(item.publishedAt) : new Date(),
      source: sourceName,
      icon,
      color,
    }));
  } catch (err) {
    console.warn(`[Elene] News fetch failed for ${sourceName}:`, err.message);
    return [];
  }
}

// Fetch all 6 sources in parallel
export async function fetchAllNews() {
  const sources = [
    { name: "Reuters",        query: "site:reuters.com latest stock market crypto financial news today",       icon: "🔴", color: "#ff6b35" },
    { name: "Yahoo Finance",  query: "site:finance.yahoo.com latest market stock crypto news today",          icon: "🟣", color: "#a855f7" },
    { name: "Bloomberg",      query: "site:bloomberg.com latest markets technology crypto stocks news today",  icon: "⚫", color: "#c0c0c0" },
    { name: "CoinDesk",       query: "site:coindesk.com latest cryptocurrency bitcoin ethereum crypto news",   icon: "🟡", color: "#ffa726" },
    { name: "CoinGecko",      query: "site:coingecko.com OR blog.coingecko.com latest crypto news analysis",  icon: "🟢", color: "#00e5a0" },
    { name: "Seeking Alpha",  query: "site:seekingalpha.com latest stock market investment news analysis",     icon: "🔵", color: "#0099ff" },
  ];

  const results = await Promise.allSettled(
    sources.map(s => fetchNewsForSource(s.name, s.query, s.icon, s.color))
  );

  const all = results
    .filter(r => r.status === "fulfilled")
    .flatMap(r => r.value)
    .filter(a => a.title && a.title.length > 10);

  // Deduplicate
  const seen = new Set();
  const deduped = all.filter(item => {
    const key = item.title.toLowerCase().slice(0, 60);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return deduped.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
}

// Run news-driven analysis — returns per-symbol score/headlines
export function runNewsAnalysis(articles, symbols) {
  const result = {};
  symbols.forEach(sym => { result[sym] = { score: 0, count: 0, headlines: [] }; });

  articles.forEach(article => {
    const text = `${article.title} ${article.description}`;
    const matched = matchAssetsToNews(text);
    const sent = scoreSentiment(text);

    matched.forEach(sym => {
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

// Additional keywords for expanded asset list
Object.assign(ASSET_KEYWORDS, {
  STX:["stacks","stx","bitcoin layer 2"],
  MATIC:["polygon","matic","layer 2"],
  SAND:["sandbox","sand metaverse"],
  MANA:["decentraland","mana"],
  AXS:["axie infinity","axs"],
  THETA:["theta network","theta token"],
  VET:["vechain","vet"],
  ALGO:["algorand","algo"],
  HBAR:["hedera","hbar","hashgraph"],
  XLM:["stellar","xlm","lumens"],
  EGLD:["multiversx","egld","elrond"],
  FTM:["fantom","ftm"],
  ONE:["harmony","one crypto"],
  ZIL:["zilliqa","zil"],
  ENJ:["enjin","enj"],
  CHZ:["chiliz","chz","socios"],
  BAT:["basic attention token","bat","brave browser"],
  CRV:["curve dao","crv","curve finance"],
  AAVE:["aave","defi lending"],
  COMP:["compound finance","comp"],
  SNX:["synthetix","snx"],
  MKR:["maker dao","mkr"],
  YFI:["yearn finance","yfi"],
  SUSHI:["sushiswap","sushi"],
  "1INCH":["1inch","dex aggregator"],
  LDO:["lido dao","ldo","liquid staking"],
  RPL:["rocket pool","rpl"],
  GRT:["the graph","grt","indexing"],
  OCEAN:["ocean protocol","ocean"],
  NMR:["numeraire","nmr"],
  BAND:["band protocol","band"],
  API3:["api3","decentralized api"],
  QNT:["quant network","qnt"],
  ROSE:["oasis network","rose"],
  KAVA:["kava","defi cosmos"],
  CELO:["celo","mobile defi"],
  SKL:["skale","skl"],
  STG:["stargate finance","stg"],
  BLUR:["blur nft","blur marketplace"],
  IMX:["immutable x","imx","nft gaming"],
  DYDX:["dydx","perp dex"],
  GMX:["gmx","perp trading"],
  PENDLE:["pendle","yield trading"],
  JTO:["jito","solana mev"],
  PYTH:["pyth network","oracle"],
  JUP:["jupiter exchange","jup solana"],
  WIF:["dogwifhat","wif"],
  BONK:["bonk","solana meme"],
  PEPE:["pepe coin","pepe meme"],
  FLOKI:["floki","elon dog"],
  TURBO:["turbo coin","turbo meme"],
  BOME:["book of meme","bome"],
  MEW:["cat in a dogs world","mew"],
  NOT:["notcoin","not"],
  ZK:["zksync","zk rollup"],
  STRK:["starknet","strk"],
  EIGEN:["eigenlayer","eigen","restaking"],
  ETHFI:["ether.fi","ethfi","liquid restaking"],
  REZ:["renzo","rez"],
  BB:["bouncebit","bb"],
  TRX:["tron","trx","justin sun"],
  XMR:["monero","xmr","privacy coin"],
  FIL:["filecoin","fil","storage"],
  KAS:["kaspa","kas"],
  TIA:["celestia","tia","modular blockchain"],
  MNT:["mantle","mnt"],
  W:["wormhole","cross-chain bridge"],
  BRETT:["brett","base meme"],
  IO:["io.net","decentralized gpu"],
  ZETA:["zetachain","zeta"],
  OMNI:["omni network","omni"],
  SAGA:["saga blockchain","saga"],
  PORTAL:["portal gaming","portal"],
  // Metals & Commodities
  GLD:["gold etf","gold price","gld","precious metals","gold rally"],
  IAU:["ishares gold","iau","gold trust"],
  GDX:["gold miners","gdx","mining stocks"],
  GDXJ:["junior gold miners","gdxj"],
  SLV:["silver etf","slv","silver price"],
  SIVR:["silver trust","sivr"],
  PPLT:["platinum etf","pplt","platinum price"],
  PALL:["palladium etf","pall","palladium"],
  CPER:["copper etf","cper","copper price"],
  DBB:["base metals","dbb"],
  DBA:["agriculture etf","dba","farm commodities"],
  DBC:["commodity etf","dbc"],
  USO:["oil etf","uso","crude oil","wti"],
  UNG:["natural gas etf","ung","natural gas price"],
  WEAT:["wheat etf","weat","wheat price"],
  CORN:["corn etf","corn price","corn futures"],
  SOYB:["soybean etf","soyb","soybean"],
  JJC:["copper futures","jjc"],
  JJN:["nickel etf","jjn","nickel price"],
  BAL:["cotton etf","bal","cotton price"],
  // Extra stocks
  INTC:["intel","intc","intel foundry"],
  QCOM:["qualcomm","qcom","snapdragon"],
  AVGO:["broadcom","avgo"],
  MU:["micron","mu","memory chips","dram"],
  ASML:["asml","euv lithography"],
  ORCL:["oracle","orcl","cloud database"],
  CRM:["salesforce","crm","marc benioff"],
  NOW:["servicenow","snow"],
  PANW:["palo alto","panw"],
  ZS:["zscaler","zs"],
  NET:["cloudflare","net"],
  DDOG:["datadog","ddog"],
  MDB:["mongodb","mdb"],
  GTLB:["gitlab","gtlb"],
  PATH:["uipath","path"],
  BBAI:["bigbear ai","bbai"],
  SOUN:["soundhound","soun","voice ai"],
  RXRX:["recursion pharma","rxrx"],
  MARA:["marathon digital","mara","bitcoin mining"],
  RIOT:["riot platforms","riot","mining"],
  HUT:["hut 8","hut mining"],
  CLSK:["cleanspark","clsk"],
  IREN:["iris energy","iren"],
  CORZ:["core scientific","corz"],
  IBIT:["ishares bitcoin","ibit","bitcoin etf"],
  BABA:["alibaba","baba","jack ma","china tech"],
  NIO:["nio ev","nio inc","chinese ev"],
  XPEV:["xpeng","xpev"],
  LI:["li auto","li motor"],
  RIVN:["rivian","rivn"],
  LCID:["lucid motors","lcid"],
  F:["ford motor","ford ev","ford f"],
  GM:["general motors","gm","ultium"],
  NFLX:["netflix","nflx","streaming"],
  DIS:["disney","dis","disney+","espn"],
  SPOT:["spotify","spot"],
  UBER:["uber","rideshare"],
  LYFT:["lyft","ride sharing"],
  ABNB:["airbnb","abnb"],
  DASH:["doordash","dash","food delivery"],
  SQ:["block inc","square","sq crypto","jack dorsey"],
  PYPL:["paypal","pypl"],
  V:["visa","visa card"],
  MA:["mastercard","ma"],
  JPM:["jpmorgan","jpm","jamie dimon"],
  GS:["goldman sachs","gs"],
  MS:["morgan stanley","ms"],
  BRKB:["berkshire hathaway","buffett","warren buffett"],
  LLY:["eli lilly","lly","ozempic","glp-1"],
  MRNA:["moderna","mrna","mrna vaccine"],
  PFE:["pfizer","pfe"],
});
