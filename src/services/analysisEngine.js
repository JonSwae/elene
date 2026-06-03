// analysisEngine.js — 100 crypto + 100 stocks/metals/commodities

const R = (min, max, dec = 2) =>
  parseFloat((Math.random() * (max - min) + min).toFixed(dec));

export const BASE_PRICES = {
  // Crypto
  BTC:67000,ETH:3500,SOL:145,BNB:380,XRP:0.52,ADA:0.42,DOGE:0.13,AVAX:28,
  DOT:6.8,LINK:14.2,UNI:9.1,LTC:82,NEAR:5.4,APT:7.2,ARB:0.82,TON:6.1,
  SUI:1.4,ICP:8.9,INJ:21.5,OP:1.8,ATOM:8.2,RENDER:7.5,FET:1.8,WLD:4.2,
  SEI:0.45,STX:2.1,MATIC:0.88,SAND:0.42,MANA:0.38,AXS:6.2,THETA:1.9,
  VET:0.038,ALGO:0.18,HBAR:0.10,XLM:0.13,EGLD:42,FTM:0.72,ONE:0.018,
  ZIL:0.022,ENJ:0.28,CHZ:0.095,BAT:0.22,CRV:0.52,AAVE:92,COMP:52,
  SNX:2.8,MKR:1650,YFI:8200,SUSHI:1.1,"1INCH":0.42,LDO:1.9,RPL:18,
  GRT:0.18,OCEAN:0.62,NMR:18,BAND:1.4,API3:1.8,QNT:92,ROSE:0.085,
  KAVA:0.72,CELO:0.58,SKL:0.045,STG:0.38,BLUR:0.18,IMX:1.65,DYDX:1.4,
  GMX:28,PENDLE:3.2,JTO:2.8,PYTH:0.38,JUP:0.88,WIF:2.1,BONK:0.000028,
  PEPE:0.0000092,FLOKI:0.00018,TURBO:0.0038,BOME:0.0092,MEW:0.0042,
  NOT:0.0085,ZK:0.18,STRK:0.48,EIGEN:3.2,ETHFI:3.8,REZ:0.12,BB:0.038,
  // Stocks & Metals
  NVDA:890,AAPL:175,MSFT:415,TSLA:185,META:510,AMZN:185,GOOGL:175,
  AMD:155,PLTR:22,SMCI:840,MSTR:1400,COIN:225,SOFI:8.5,SHOP:72,
  RKLB:18,IONQ:12,CRWD:370,SNOW:145,TSM:155,ARM:135,HOOD:18,CELH:52,
  APP:85,HIMS:22,AFRM:38,INTC:32,QCOM:165,AVGO:185,MU:115,ASML:875,
  ORCL:115,CRM:285,NOW:735,PANW:315,ZS:185,NET:92,DDOG:115,MDB:385,
  GTLB:52,PATH:22,AI:28,BBAI:3.8,SOUN:5.2,GFAI:1.2,CLBT:8.5,RXRX:8.2,
  ARKG:6.8,ARKK:48,ARKW:62,BITO:22,IBIT:38,FBTC:42,MARA:18,RIOT:9.2,
  HUT:8.5,BTBT:2.8,WULF:2.2,CIFR:4.8,CLSK:9.8,IREN:8.5,CORZ:12,
  // Metals & Commodities (ETF proxies)
  GLD:185,SLV:22,GDX:32,GDXJ:38,IAU:48,SIVR:23,PPLT:82,PALL:52,
  CPER:28,DBB:18,DBA:18,DBC:22,USO:72,UNG:6.8,WEAT:5.2,CORN:22,
  SOYB:25,JJC:42,JJN:18,BAL:38,
};

export const CRYPTO_SEEDS = [
  {id:"bitcoin",symbol:"BTC",name:"Bitcoin"},
  {id:"ethereum",symbol:"ETH",name:"Ethereum"},
  {id:"solana",symbol:"SOL",name:"Solana"},
  {id:"binancecoin",symbol:"BNB",name:"BNB"},
  {id:"ripple",symbol:"XRP",name:"XRP"},
  {id:"cardano",symbol:"ADA",name:"Cardano"},
  {id:"dogecoin",symbol:"DOGE",name:"Dogecoin"},
  {id:"avalanche-2",symbol:"AVAX",name:"Avalanche"},
  {id:"polkadot",symbol:"DOT",name:"Polkadot"},
  {id:"chainlink",symbol:"LINK",name:"Chainlink"},
  {id:"uniswap",symbol:"UNI",name:"Uniswap"},
  {id:"litecoin",symbol:"LTC",name:"Litecoin"},
  {id:"near",symbol:"NEAR",name:"NEAR Protocol"},
  {id:"aptos",symbol:"APT",name:"Aptos"},
  {id:"arbitrum",symbol:"ARB",name:"Arbitrum"},
  {id:"the-open-network",symbol:"TON",name:"Toncoin"},
  {id:"sui",symbol:"SUI",name:"Sui"},
  {id:"internet-computer",symbol:"ICP",name:"Internet Computer"},
  {id:"injective-protocol",symbol:"INJ",name:"Injective"},
  {id:"optimism",symbol:"OP",name:"Optimism"},
  {id:"cosmos",symbol:"ATOM",name:"Cosmos"},
  {id:"render-token",symbol:"RENDER",name:"Render"},
  {id:"fetch-ai",symbol:"FET",name:"Fetch.ai"},
  {id:"worldcoin-wld",symbol:"WLD",name:"Worldcoin"},
  {id:"sei-network",symbol:"SEI",name:"Sei"},
  {id:"blockstack",symbol:"STX",name:"Stacks"},
  {id:"matic-network",symbol:"MATIC",name:"Polygon"},
  {id:"the-sandbox",symbol:"SAND",name:"The Sandbox"},
  {id:"decentraland",symbol:"MANA",name:"Decentraland"},
  {id:"axie-infinity",symbol:"AXS",name:"Axie Infinity"},
  {id:"theta-token",symbol:"THETA",name:"Theta Network"},
  {id:"vechain",symbol:"VET",name:"VeChain"},
  {id:"algorand",symbol:"ALGO",name:"Algorand"},
  {id:"hedera-hashgraph",symbol:"HBAR",name:"Hedera"},
  {id:"stellar",symbol:"XLM",name:"Stellar"},
  {id:"elrond-erd-2",symbol:"EGLD",name:"MultiversX"},
  {id:"fantom",symbol:"FTM",name:"Fantom"},
  {id:"harmony",symbol:"ONE",name:"Harmony"},
  {id:"zilliqa",symbol:"ZIL",name:"Zilliqa"},
  {id:"enjincoin",symbol:"ENJ",name:"Enjin Coin"},
  {id:"chiliz",symbol:"CHZ",name:"Chiliz"},
  {id:"basic-attention-token",symbol:"BAT",name:"Basic Attention Token"},
  {id:"curve-dao-token",symbol:"CRV",name:"Curve DAO"},
  {id:"aave",symbol:"AAVE",name:"Aave"},
  {id:"compound-governance-token",symbol:"COMP",name:"Compound"},
  {id:"havven",symbol:"SNX",name:"Synthetix"},
  {id:"maker",symbol:"MKR",name:"Maker"},
  {id:"yearn-finance",symbol:"YFI",name:"yearn.finance"},
  {id:"sushi",symbol:"SUSHI",name:"SushiSwap"},
  {id:"1inch",symbol:"1INCH",name:"1inch"},
  {id:"lido-dao",symbol:"LDO",name:"Lido DAO"},
  {id:"rocket-pool",symbol:"RPL",name:"Rocket Pool"},
  {id:"the-graph",symbol:"GRT",name:"The Graph"},
  {id:"ocean-protocol",symbol:"OCEAN",name:"Ocean Protocol"},
  {id:"numeraire",symbol:"NMR",name:"Numeraire"},
  {id:"band-protocol",symbol:"BAND",name:"Band Protocol"},
  {id:"api3",symbol:"API3",name:"API3"},
  {id:"quant-network",symbol:"QNT",name:"Quant"},
  {id:"oasis-network",symbol:"ROSE",name:"Oasis Network"},
  {id:"kava",symbol:"KAVA",name:"Kava"},
  {id:"celo",symbol:"CELO",name:"Celo"},
  {id:"skale",symbol:"SKL",name:"SKALE"},
  {id:"stargate-finance",symbol:"STG",name:"Stargate Finance"},
  {id:"blur",symbol:"BLUR",name:"Blur"},
  {id:"immutable-x",symbol:"IMX",name:"Immutable X"},
  {id:"dydx",symbol:"DYDX",name:"dYdX"},
  {id:"gmx",symbol:"GMX",name:"GMX"},
  {id:"pendle",symbol:"PENDLE",name:"Pendle"},
  {id:"jito-governance-token",symbol:"JTO",name:"Jito"},
  {id:"pyth-network",symbol:"PYTH",name:"Pyth Network"},
  {id:"jupiter-exchange-solana",symbol:"JUP",name:"Jupiter"},
  {id:"dogwifcoin",symbol:"WIF",name:"dogwifhat"},
  {id:"bonk",symbol:"BONK",name:"Bonk"},
  {id:"pepe",symbol:"PEPE",name:"Pepe"},
  {id:"floki",symbol:"FLOKI",name:"FLOKI"},
  {id:"turbo",symbol:"TURBO",name:"Turbo"},
  {id:"book-of-meme",symbol:"BOME",name:"Book of Meme"},
  {id:"cat-in-a-dogs-world",symbol:"MEW",name:"cat in a dogs world"},
  {id:"notcoin",symbol:"NOT",name:"Notcoin"},
  {id:"zksync",symbol:"ZK",name:"zkSync"},
  {id:"starknet",symbol:"STRK",name:"Starknet"},
  {id:"eigenlayer",symbol:"EIGEN",name:"EigenLayer"},
  {id:"ether-fi",symbol:"ETHFI",name:"ether.fi"},
  {id:"renzo",symbol:"REZ",name:"Renzo"},
  {id:"bouncebit",symbol:"BB",name:"BounceBit"},
  {id:"tron",symbol:"TRX",name:"TRON"},
  {id:"monero",symbol:"XMR",name:"Monero"},
  {id:"filecoin",symbol:"FIL",name:"Filecoin"},
  {id:"kaspa",symbol:"KAS",name:"Kaspa"},
  {id:"celestia",symbol:"TIA",name:"Celestia"},
  {id:"mantle",symbol:"MNT",name:"Mantle"},
  {id:"first-digital-usd",symbol:"FDUSD",name:"First Digital USD"},
  {id:"wormhole",symbol:"W",name:"Wormhole"},
  {id:"brett-based",symbol:"BRETT",name:"Brett"},
  {id:"io-net",symbol:"IO",name:"io.net"},
  {id:"zeta-chain",symbol:"ZETA",name:"ZetaChain"},
  {id:"omni-network",symbol:"OMNI",name:"Omni Network"},
  {id:"saga-2",symbol:"SAGA",name:"Saga"},
  {id:"portal",symbol:"PORTAL",name:"Portal"},
];

export const STOCK_SEEDS = [
  // Tech Giants
  {id:"NVDA",symbol:"NVDA",name:"NVIDIA Corp",sector:"Semiconductors",exchange:"NASDAQ"},
  {id:"AAPL",symbol:"AAPL",name:"Apple Inc",sector:"Technology",exchange:"NASDAQ"},
  {id:"MSFT",symbol:"MSFT",name:"Microsoft Corp",sector:"Technology",exchange:"NASDAQ"},
  {id:"TSLA",symbol:"TSLA",name:"Tesla Inc",sector:"EV/Auto",exchange:"NASDAQ"},
  {id:"META",symbol:"META",name:"Meta Platforms",sector:"Social/AI",exchange:"NASDAQ"},
  {id:"AMZN",symbol:"AMZN",name:"Amazon.com",sector:"Cloud/E-Commerce",exchange:"NASDAQ"},
  {id:"GOOGL",symbol:"GOOGL",name:"Alphabet Inc",sector:"Technology",exchange:"NASDAQ"},
  {id:"AMD",symbol:"AMD",name:"AMD",sector:"Semiconductors",exchange:"NASDAQ"},
  {id:"INTC",symbol:"INTC",name:"Intel Corp",sector:"Semiconductors",exchange:"NASDAQ"},
  {id:"QCOM",symbol:"QCOM",name:"Qualcomm",sector:"Semiconductors",exchange:"NASDAQ"},
  {id:"AVGO",symbol:"AVGO",name:"Broadcom Inc",sector:"Semiconductors",exchange:"NASDAQ"},
  {id:"MU",symbol:"MU",name:"Micron Technology",sector:"Semiconductors",exchange:"NASDAQ"},
  {id:"ASML",symbol:"ASML",name:"ASML Holding",sector:"Semiconductors",exchange:"NASDAQ"},
  {id:"TSM",symbol:"TSM",name:"Taiwan Semiconductor",sector:"Semiconductors",exchange:"NYSE"},
  {id:"ARM",symbol:"ARM",name:"Arm Holdings",sector:"Semiconductors",exchange:"NASDAQ"},
  {id:"SMCI",symbol:"SMCI",name:"Super Micro Computer",sector:"AI Infrastructure",exchange:"NASDAQ"},
  // AI / Software
  {id:"PLTR",symbol:"PLTR",name:"Palantir Technologies",sector:"AI/Defense",exchange:"NYSE"},
  {id:"CRWD",symbol:"CRWD",name:"CrowdStrike",sector:"Cybersecurity",exchange:"NASDAQ"},
  {id:"SNOW",symbol:"SNOW",name:"Snowflake Inc",sector:"Data/Cloud",exchange:"NYSE"},
  {id:"ORCL",symbol:"ORCL",name:"Oracle Corp",sector:"Enterprise Software",exchange:"NYSE"},
  {id:"CRM",symbol:"CRM",name:"Salesforce Inc",sector:"CRM/Cloud",exchange:"NYSE"},
  {id:"NOW",symbol:"NOW",name:"ServiceNow",sector:"Enterprise Software",exchange:"NYSE"},
  {id:"PANW",symbol:"PANW",name:"Palo Alto Networks",sector:"Cybersecurity",exchange:"NASDAQ"},
  {id:"ZS",symbol:"ZS",name:"Zscaler",sector:"Cybersecurity",exchange:"NASDAQ"},
  {id:"NET",symbol:"NET",name:"Cloudflare",sector:"Cloud Security",exchange:"NYSE"},
  {id:"DDOG",symbol:"DDOG",name:"Datadog",sector:"Observability",exchange:"NASDAQ"},
  {id:"MDB",symbol:"MDB",name:"MongoDB",sector:"Database",exchange:"NASDAQ"},
  {id:"GTLB",symbol:"GTLB",name:"GitLab",sector:"DevOps",exchange:"NASDAQ"},
  {id:"PATH",symbol:"PATH",name:"UiPath",sector:"AI Automation",exchange:"NYSE"},
  {id:"AI",symbol:"AI",name:"C3.ai",sector:"Enterprise AI",exchange:"NYSE"},
  // AI Pure-Plays
  {id:"BBAI",symbol:"BBAI",name:"BigBear.ai",sector:"AI Analytics",exchange:"NYSE"},
  {id:"SOUN",symbol:"SOUN",name:"SoundHound AI",sector:"Voice AI",exchange:"NASDAQ"},
  {id:"GFAI",symbol:"GFAI",name:"Guardforce AI",sector:"Security AI",exchange:"NASDAQ"},
  {id:"RXRX",symbol:"RXRX",name:"Recursion Pharma",sector:"AI Drug Discovery",exchange:"NASDAQ"},
  {id:"APP",symbol:"APP",name:"Applovin Corp",sector:"Ad Tech/AI",exchange:"NASDAQ"},
  // Crypto-adjacent
  {id:"MSTR",symbol:"MSTR",name:"MicroStrategy",sector:"Bitcoin Treasury",exchange:"NASDAQ"},
  {id:"COIN",symbol:"COIN",name:"Coinbase Global",sector:"Crypto Exchange",exchange:"NASDAQ"},
  {id:"HOOD",symbol:"HOOD",name:"Robinhood Markets",sector:"Fintech",exchange:"NASDAQ"},
  {id:"MARA",symbol:"MARA",name:"Marathon Digital",sector:"Bitcoin Mining",exchange:"NASDAQ"},
  {id:"RIOT",symbol:"RIOT",name:"Riot Platforms",sector:"Bitcoin Mining",exchange:"NASDAQ"},
  {id:"HUT",symbol:"HUT",name:"Hut 8 Mining",sector:"Bitcoin Mining",exchange:"NASDAQ"},
  {id:"CLSK",symbol:"CLSK",name:"CleanSpark",sector:"Bitcoin Mining",exchange:"NASDAQ"},
  {id:"IREN",symbol:"IREN",name:"Iris Energy",sector:"Bitcoin Mining",exchange:"NASDAQ"},
  {id:"CORZ",symbol:"CORZ",name:"Core Scientific",sector:"Bitcoin Mining",exchange:"NASDAQ"},
  {id:"IBIT",symbol:"IBIT",name:"iShares Bitcoin ETF",sector:"Bitcoin ETF",exchange:"NASDAQ"},
  // Fintech
  {id:"SOFI",symbol:"SOFI",name:"SoFi Technologies",sector:"Fintech",exchange:"NASDAQ"},
  {id:"AFRM",symbol:"AFRM",name:"Affirm Holdings",sector:"BNPL",exchange:"NASDAQ"},
  {id:"SHOP",symbol:"SHOP",name:"Shopify Inc",sector:"E-Commerce",exchange:"NYSE"},
  {id:"HIMS",symbol:"HIMS",name:"Hims & Hers Health",sector:"Health Tech",exchange:"NYSE"},
  {id:"CELH",symbol:"CELH",name:"Celsius Holdings",sector:"Beverages",exchange:"NASDAQ"},
  // Space & Deep Tech
  {id:"RKLB",symbol:"RKLB",name:"Rocket Lab USA",sector:"Space",exchange:"NASDAQ"},
  {id:"IONQ",symbol:"IONQ",name:"IonQ Inc",sector:"Quantum Computing",exchange:"NYSE"},
  // ETFs - Thematic
  {id:"ARKK",symbol:"ARKK",name:"ARK Innovation ETF",sector:"Innovation ETF",exchange:"NYSE"},
  {id:"ARKW",symbol:"ARKW",name:"ARK Next Gen Internet",sector:"Tech ETF",exchange:"NYSE"},
  {id:"BITO",symbol:"BITO",name:"ProShares Bitcoin ETF",sector:"Crypto ETF",exchange:"NYSE"},
  // === METALS & COMMODITIES (ETF proxies) ===
  {id:"GLD",symbol:"GLD",name:"SPDR Gold Shares",sector:"Gold ETF",exchange:"NYSE",commodity:true},
  {id:"IAU",symbol:"IAU",name:"iShares Gold Trust",sector:"Gold ETF",exchange:"NYSE",commodity:true},
  {id:"GDX",symbol:"GDX",name:"VanEck Gold Miners",sector:"Gold Miners ETF",exchange:"NYSE",commodity:true},
  {id:"GDXJ",symbol:"GDXJ",name:"Jr Gold Miners ETF",sector:"Gold Miners ETF",exchange:"NYSE",commodity:true},
  {id:"SLV",symbol:"SLV",name:"iShares Silver Trust",sector:"Silver ETF",exchange:"NYSE",commodity:true},
  {id:"SIVR",symbol:"SIVR",name:"abrdn Silver ETF",sector:"Silver ETF",exchange:"NYSE",commodity:true},
  {id:"PPLT",symbol:"PPLT",name:"Aberdeen Platinum ETF",sector:"Platinum ETF",exchange:"NYSE",commodity:true},
  {id:"PALL",symbol:"PALL",name:"Aberdeen Palladium ETF",sector:"Palladium ETF",exchange:"NYSE",commodity:true},
  {id:"CPER",symbol:"CPER",name:"US Copper Index Fund",sector:"Copper ETF",exchange:"NYSE",commodity:true},
  {id:"DBB",symbol:"DBB",name:"Invesco Base Metals ETF",sector:"Base Metals ETF",exchange:"NYSE",commodity:true},
  {id:"DBA",symbol:"DBA",name:"Invesco Agriculture ETF",sector:"Agriculture ETF",exchange:"NYSE",commodity:true},
  {id:"DBC",symbol:"DBC",name:"Invesco Commodity ETF",sector:"Broad Commodity",exchange:"NYSE",commodity:true},
  {id:"USO",symbol:"USO",name:"US Oil Fund",sector:"Oil ETF",exchange:"NYSE",commodity:true},
  {id:"UNG",symbol:"UNG",name:"US Natural Gas Fund",sector:"Natural Gas ETF",exchange:"NYSE",commodity:true},
  {id:"WEAT",symbol:"WEAT",name:"Teucrium Wheat Fund",sector:"Wheat ETF",exchange:"NYSE",commodity:true},
  {id:"CORN",symbol:"CORN",name:"Teucrium Corn Fund",sector:"Corn ETF",exchange:"NYSE",commodity:true},
  {id:"SOYB",symbol:"SOYB",name:"Teucrium Soybean Fund",sector:"Soybean ETF",exchange:"NYSE",commodity:true},
  {id:"JJC",symbol:"JJC",name:"iPath Copper ETN",sector:"Copper ETN",exchange:"NYSE",commodity:true},
  {id:"JJN",symbol:"JJN",name:"iPath Nickel ETN",sector:"Nickel ETN",exchange:"NYSE",commodity:true},
  {id:"BAL",symbol:"BAL",name:"iPath Cotton ETN",sector:"Cotton ETN",exchange:"NYSE",commodity:true},
  // More global stocks
  {id:"BABA",symbol:"BABA",name:"Alibaba Group",sector:"E-Commerce",exchange:"NYSE"},
  {id:"NIO",symbol:"NIO",name:"NIO Inc",sector:"EV/Auto",exchange:"NYSE"},
  {id:"XPEV",symbol:"XPEV",name:"XPeng Inc",sector:"EV/Auto",exchange:"NYSE"},
  {id:"LI",symbol:"LI",name:"Li Auto",sector:"EV/Auto",exchange:"NASDAQ"},
  {id:"RIVN",symbol:"RIVN",name:"Rivian Automotive",sector:"EV/Auto",exchange:"NASDAQ"},
  {id:"LCID",symbol:"LCID",name:"Lucid Group",sector:"EV/Auto",exchange:"NASDAQ"},
  {id:"F",symbol:"F",name:"Ford Motor",sector:"Auto",exchange:"NYSE"},
  {id:"GM",symbol:"GM",name:"General Motors",sector:"Auto",exchange:"NYSE"},
  {id:"NFLX",symbol:"NFLX",name:"Netflix Inc",sector:"Streaming",exchange:"NASDAQ"},
  {id:"DIS",symbol:"DIS",name:"Walt Disney Co",sector:"Entertainment",exchange:"NYSE"},
  {id:"SPOT",symbol:"SPOT",name:"Spotify Technology",sector:"Music Streaming",exchange:"NYSE"},
  {id:"UBER",symbol:"UBER",name:"Uber Technologies",sector:"Rideshare",exchange:"NYSE"},
  {id:"LYFT",symbol:"LYFT",name:"Lyft Inc",sector:"Rideshare",exchange:"NASDAQ"},
  {id:"ABNB",symbol:"ABNB",name:"Airbnb Inc",sector:"Travel/Hospitality",exchange:"NASDAQ"},
  {id:"DASH",symbol:"DASH",name:"DoorDash Inc",sector:"Food Delivery",exchange:"NYSE"},
  {id:"SQ",symbol:"SQ",name:"Block Inc",sector:"Fintech/Crypto",exchange:"NYSE"},
  {id:"PYPL",symbol:"PYPL",name:"PayPal Holdings",sector:"Fintech",exchange:"NASDAQ"},
  {id:"V",symbol:"V",name:"Visa Inc",sector:"Payments",exchange:"NYSE"},
  {id:"MA",symbol:"MA",name:"Mastercard",sector:"Payments",exchange:"NYSE"},
  {id:"JPM",symbol:"JPM",name:"JPMorgan Chase",sector:"Banking",exchange:"NYSE"},
  {id:"GS",symbol:"GS",name:"Goldman Sachs",sector:"Investment Banking",exchange:"NYSE"},
  {id:"MS",symbol:"MS",name:"Morgan Stanley",sector:"Investment Banking",exchange:"NYSE"},
  {id:"BRK-B",symbol:"BRKB",name:"Berkshire Hathaway",sector:"Conglomerate",exchange:"NYSE"},
  {id:"LLY",symbol:"LLY",name:"Eli Lilly",sector:"Pharmaceuticals",exchange:"NYSE"},
  {id:"MRNA",symbol:"MRNA",name:"Moderna Inc",sector:"Biotech",exchange:"NASDAQ"},
  {id:"PFE",symbol:"PFE",name:"Pfizer Inc",sector:"Pharmaceuticals",exchange:"NYSE"},
];

export function buildTA(price, newsScore = 0) {
  const rsi   = Math.min(90, Math.max(10, R(22,78,1) + newsScore*1.8));
  const macd  = R(-6,6,2) + newsScore*0.25;
  const stoch = Math.min(99, Math.max(1, R(10,92,1) + newsScore*1.2));
  const ema50  = price*(1+R(-0.06,0.06));
  const ema200 = price*(1+R(-0.12,0.12));
  const adx    = R(15,65,1);
  const atr    = price*R(0.01,0.04);
  const vol    = ["High","Normal","Low"][Math.floor(Math.random()*3)];
  const bb     = ["Upper Band","Middle Band","Lower Band"][Math.floor(Math.random()*3)];
  const williamsR = R(-100,0,1);
  const cci    = R(-200,200,1);
  const obv    = newsScore>0?"Increasing":newsScore<0?"Decreasing":"Neutral";

  const bullScore = (rsi<35?2:0)+(macd>0.5?2:0)+(stoch<25?1:0)+(newsScore>0?newsScore:0);
  const bearScore = (rsi>68?2:0)+(macd<-0.5?2:0)+(stoch>75?1:0)+(newsScore<0?Math.abs(newsScore):0);

  let signal, confidence;
  if (bullScore>bearScore+2)      { signal="BUY";   confidence=Math.min(97,R(68,88)+bullScore*1.5); }
  else if (bearScore>bullScore+2) { signal="SHORT";  confidence=Math.min(95,R(65,85)+bearScore*1.5); }
  else if (rsi>62)                { signal="SELL";   confidence=R(58,76); }
  else                            { signal="HOLD";   confidence=R(45,65); }

  return {
    rsi:parseFloat(rsi.toFixed(1)), macd:parseFloat(macd.toFixed(2)),
    stoch:parseFloat(stoch.toFixed(1)), ema50:ema50.toFixed(2), ema200:ema200.toFixed(2),
    adx:parseFloat(adx.toFixed(1)), atr:atr.toFixed(2), vol, bb,
    williamsR, cci, obv, signal, confidence:parseFloat(confidence.toFixed(1)), newsScore,
  };
}

export function buildFA(type, symbol, sector, isCommodity) {
  if (isCommodity) {
    return {
      "Asset Class": "Commodity / ETF",
      "Sector": sector||"Commodities",
      "AUM": "$"+R(0.5,120,1)+"B",
      "Expense Ratio": R(0.1,0.75,2)+"%",
      "Underlying": symbol.includes("GLD")||symbol.includes("IAU")?"Physical Gold":
                    symbol.includes("SLV")?"Physical Silver":
                    symbol.includes("USO")?"WTI Crude Oil":
                    symbol.includes("GDX")?"Gold Mining Stocks":"Various",
      "YTD Return": R(-15,35,1)+"%",
      "52W High/Low": "$"+R(50,300,0)+" / $"+R(10,80,0),
      "Correlation to BTC": R(-0.3,0.85,2),
      "Inflation Hedge": ["Strong","Moderate","Weak"][Math.floor(Math.random()*3)],
    };
  }
  if (type==="crypto") {
    return {
      "Market Cap": "$"+R(0.5,950,1)+"B",
      "24h Volume": "$"+R(0.05,80,1)+"B",
      "Circulating Supply": R(10,900,0)+"M tokens",
      "Developer Activity": ["Very High","High","Moderate","Low"][Math.floor(Math.random()*4)],
      "On-Chain Txns": R(50,3000,0)+"K/day",
      "Network Dominance": R(0.01,48,2)+"%",
      "Holders (est.)": R(5,15000,0)+"K wallets",
      "Staking APY": R(0,22,1)+"%",
    };
  }
  return {
    "Market Cap": "$"+R(1,3800,0)+"B",
    "P/E Ratio": R(8,120,1)+"x",
    "EPS (TTM)": "$"+R(0.1,25,2),
    "Revenue Growth (YoY)": R(-10,65,1)+"%",
    "Profit Margin": R(2,55,1)+"%",
    "Sector": sector||"Technology",
    "Analyst Rating": ["Strong Buy","Buy","Hold","Sell"][Math.floor(Math.random()*4)],
    "52W High/Low": "$"+R(80,1200,0)+" / $"+R(10,200,0),
    "Short Interest": R(0.5,25,1)+"%",
  };
}

export function buildSparkline(price, change) {
  const pts=[]; let p=price*(1-change/100);
  for(let i=0;i<28;i++){p=p*(1+(Math.random()-0.48)*0.028);pts.push(p);}
  pts[pts.length-1]=price;
  const mn=Math.min(...pts),mx=Math.max(...pts);
  const norm=v=>44-((v-mn)/(mx-mn||1))*40;
  return pts.map((v,i)=>`${i*3.4},${norm(v).toFixed(1)}`).join(" ");
}

export function assetColor(sym) {
  const p=["#00e5a0","#0099ff","#ff6b35","#a855f7","#ffa726","#e91e8c","#00bcd4","#ff5252","#69f0ae","#40c4ff"];
  return p[(sym.charCodeAt(0)+(sym.charCodeAt(1)||0))%p.length];
}

export function fmtPrice(p) {
  if(!p) return "$0.00";
  if(p>=1000) return "$"+p.toLocaleString("en-US",{maximumFractionDigits:0});
  if(p>=1)    return "$"+p.toFixed(2);
  if(p>=0.001) return "$"+p.toFixed(4);
  return "$"+p.toFixed(8);
}

export function fmtPct(v) {
  return (v>=0?"+":"")+parseFloat(v).toFixed(2)+"%";
}

export function timeAgo(date) {
  const diff=(Date.now()-new Date(date).getTime())/1000;
  if(diff<60)    return Math.round(diff)+"s ago";
  if(diff<3600)  return Math.round(diff/60)+"m ago";
  if(diff<86400) return Math.round(diff/3600)+"h ago";
  return Math.round(diff/86400)+"d ago";
}
