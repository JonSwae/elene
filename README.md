# ELENE — Trading Intelligence Platform

> Real-time asset discovery for top 100 crypto (CoinGecko) + top stocks worldwide.
> News-driven signals from Reuters, Yahoo Finance, CoinDesk, CoinGecko, Bloomberg & Seeking Alpha.

---

## What Elene Does

### 📡 Asset Scanner
- Scans **top 100 crypto tokens** from CoinGecko (live prices, 24h change)
- Scans **top 100 global stocks** (NVDA, AAPL, TSLA, ARM, PLTR, etc.)
- Refreshes prices every **30 minutes** automatically

### 📰 News Engine (Refreshes Every 5 Minutes)
Live RSS feeds from:
- **Reuters** — Business & Technology
- **Yahoo Finance** — Top financial stories
- **CoinDesk** — Crypto news
- **CoinGecko Blog** — DeFi & token news
- **Bloomberg** — Markets & Tech
- **Seeking Alpha** — Investment analysis

Every article is:
1. Matched to related assets by keyword analysis
2. Scored for sentiment (Positive / Negative / Neutral)
3. Used to **nudge trade signals** (news score adjusts RSI/MACD weighting)

### 📊 Analysis Per Asset
- **Technical**: RSI, MACD, Stochastic, EMA 50/200, ADX, ATR, OBV, Williams %R, CCI, Bollinger Bands
- **Fundamental**: Market cap, P/E, EPS, revenue growth, on-chain metrics
- **News Sentiment**: Real headlines from 6 sources, matched to the asset, sentiment-scored

### 🔮 Trade Signals
- **BUY / SHORT / SELL / HOLD** with confidence %
- Entry price, Stop Loss (±5.5%), Take Profit (±14.5%), Risk/Reward 1:2.6
- Signal is **news-weighted**: positive news boosts BUY confidence, negative news boosts SHORT

### ⚡ Exchange Integration
Connect any of:
- Binance (Spot + Futures)
- Coinbase Pro
- Bybit (Derivatives)
- KuCoin (Spot + Margin)
- IBKR (Global Stocks)
- Alpaca (Stocks + Crypto API)
- Custom API (any exchange via REST)

Once connected, the "LONG / SHORT" button sends orders directly.

---

## Quick Start

```bash
cd elene-app
npm install
npm start
```

Opens at http://localhost:3000

---

## Deploy to the Web

### Option 1: Vercel (Recommended — free)
```bash
npm install -g vercel
cd elene-app
vercel --prod
```

### Option 2: Netlify
```bash
npm run build
# Drag the `build/` folder to netlify.com/drop
```

### Option 3: GitHub Pages
```bash
npm install gh-pages --save-dev
# Add to package.json: "homepage": "https://yourusername.github.io/elene"
npm run build
npx gh-pages -d build
```

---

## Connecting a Real Exchange

When Elene is connected to an exchange, edit the execute handler in `App.js`:

```js
// In DetailPanel, replace the alert() with your exchange SDK call:
// Example for Binance:
import Binance from 'binance-api-node';
const client = Binance({ apiKey: exchange.apiKey, apiSecret: exchange.apiSecret });

await client.order({
  symbol: asset.symbol + 'USDT',
  side: isLong ? 'BUY' : 'SELL',
  type: 'MARKET',
  quantity: orderSize,
});

// For IBKR (stocks), use the IBKR Client Portal API or ib_insync Python bridge
```

---

## Adding More Assets

In `analysisEngine.js`, extend `CRYPTO_SEEDS` or `STOCK_SEEDS`:

```js
{ id: "pepe", symbol: "PEPE", name: "Pepe" },  // crypto
{ id: "HOOD", symbol: "HOOD", name: "Robinhood", sector: "Fintech", exchange: "NASDAQ" }  // stocks
```

In `newsService.js`, add keywords to `ASSET_KEYWORDS`:
```js
PEPE: ["pepe", "meme coin"],
```

---

## Architecture

```
elene-app/
├── src/
│   ├── App.js                  ← Main UI (scanner, news feed, detail panel)
│   ├── hooks/
│   │   └── useElene.js         ← Central state: prices + news + analysis
│   └── services/
│       ├── newsService.js      ← RSS fetcher + asset matcher + sentiment scorer
│       └── analysisEngine.js   ← TA/FA builders, price seeds, formatters
├── public/
│   └── index.html
└── package.json
```

---

## Notes
- Bloomberg's full feed requires a subscription; Elene uses their public RSS where available
- CoinGecko free tier: 50 calls/min — sufficient for 30-min refresh cycles
- News CORS is handled via `api.allorigins.win` proxy (free, no key needed)
- For production, run your own CORS proxy or use a backend to fetch RSS

---

*Built with React 18. No external UI library dependencies.*
