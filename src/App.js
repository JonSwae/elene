import { useState, useRef, useCallback } from "react";
import { useElene } from "./hooks/useElene";
import { fmtPrice, fmtPct, assetColor, timeAgo } from "./services/analysisEngine";

// ─── GLASSMORPHIC DESIGN TOKENS ───────────────────────────────────────────────
const G = {
  // Backgrounds
  bgPage:    "linear-gradient(135deg,#060a14 0%,#0b1020 40%,#080e1c 100%)",
  glass:     "rgba(255,255,255,0.04)",
  glassHov:  "rgba(255,255,255,0.07)",
  glassMed:  "rgba(255,255,255,0.06)",
  glassDark: "rgba(0,0,0,0.35)",
  glassCard: "rgba(12,18,35,0.7)",
  // Borders
  border:    "rgba(255,255,255,0.08)",
  borderHov: "rgba(255,255,255,0.16)",
  borderAcc: "rgba(0,229,160,0.35)",
  // Colors
  text:   "#eef0f7",
  muted:  "#606880",
  accent: "#00e5a0",
  blue:   "#0099ff",
  orange: "#ff6b35",
  danger: "#ff4560",
  warn:   "#ffa726",
  purple: "#a855f7",
  // Glow effects
  glowGreen:  "0 0 20px rgba(0,229,160,0.15), 0 0 60px rgba(0,229,160,0.06)",
  glowBlue:   "0 0 20px rgba(0,153,255,0.15), 0 0 60px rgba(0,153,255,0.06)",
  glowPurple: "0 0 20px rgba(168,85,247,0.15)",
  // Typography
  font: "'Syne','Helvetica Neue',sans-serif",
  mono: "'JetBrains Mono','Fira Code',monospace",
};

const glassBox = (extra={}) => ({
  background: G.glassCard,
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  border: `1px solid ${G.border}`,
  borderRadius: 16,
  ...extra,
});

const glassPanel = (extra={}) => ({
  background: "rgba(8,14,30,0.75)",
  backdropFilter: "blur(24px)",
  WebkitBackdropFilter: "blur(24px)",
  borderBottom: `1px solid ${G.border}`,
  ...extra,
});

// ─── REUSABLE COMPONENTS ──────────────────────────────────────────────────────
function SignalBadge({ signal }) {
  const map = {
    BUY:   {bg:"rgba(0,229,160,.14)",  color:"#00e5a0", border:"rgba(0,229,160,.3)"},
    SHORT: {bg:"rgba(168,85,247,.14)", color:"#a855f7", border:"rgba(168,85,247,.3)"},
    SELL:  {bg:"rgba(255,69,96,.14)",  color:"#ff4560", border:"rgba(255,69,96,.3)"},
    HOLD:  {bg:"rgba(255,167,38,.14)", color:"#ffa726", border:"rgba(255,167,38,.3)"},
  };
  const s=map[signal]||map.HOLD;
  return <span style={{fontSize:10,fontWeight:800,letterSpacing:.8,textTransform:"uppercase",padding:"3px 9px",borderRadius:6,background:s.bg,color:s.color,border:`1px solid ${s.border}`,fontFamily:G.font,backdropFilter:"blur(8px)"}}>{signal}</span>;
}

function ConfBar({ pct }) {
  const c=pct>=80?G.accent:pct>=65?G.warn:G.danger;
  return (
    <div style={{display:"flex",alignItems:"center",gap:7}}>
      <div style={{width:56,height:4,background:"rgba(255,255,255,.06)",borderRadius:2,overflow:"hidden",backdropFilter:"blur(4px)"}}>
        <div style={{width:pct+"%",height:"100%",background:`linear-gradient(90deg,${c}cc,${c})`,borderRadius:2,boxShadow:`0 0 6px ${c}88`}}/>
      </div>
      <span style={{fontSize:11,fontFamily:G.mono,color:G.muted}}>{Math.round(pct)}%</span>
    </div>
  );
}

function Spark({ pts, change }) {
  const c=change>=0?G.accent:G.danger;
  const id="g"+Math.abs(change).toFixed(0);
  return (
    <svg viewBox="0 0 95 48" preserveAspectRatio="none" style={{width:"100%",height:44}}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c} stopOpacity=".25"/>
          <stop offset="100%" stopColor={c} stopOpacity="0"/>
        </linearGradient>
      </defs>
      <polyline points={pts} fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{filter:`drop-shadow(0 0 3px ${c}88)`}}/>
    </svg>
  );
}

function GlowDot({ color=G.accent, size=7 }) {
  return <span style={{display:"inline-block",width:size,height:size,borderRadius:"50%",background:color,animation:"pulse 2s infinite",boxShadow:`0 0 8px ${color}`,flexShrink:0}}/>;
}

function SentPill({ label, color, bg }) {
  return <span style={{fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:4,background:bg,color,backdropFilter:"blur(8px)"}}>{label}</span>;
}

function GlassCard({ children, style={}, onClick, hover=false }) {
  const [hov,setHov]=useState(false);
  return (
    <div onClick={onClick}
      onMouseEnter={()=>setHov(true)}
      onMouseLeave={()=>setHov(false)}
      style={{
        background: hov&&hover ? G.glassHov : G.glass,
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        border: `1px solid ${hov&&hover?G.borderHov:G.border}`,
        borderRadius: 12,
        transition: "all .2s",
        cursor: onClick?"pointer":"default",
        ...style,
      }}>
      {children}
    </div>
  );
}

// ─── SOURCE META ──────────────────────────────────────────────────────────────
const SRC = {
  "Reuters":       {icon:"🔴",color:"#ff6b35"},
  "Yahoo Finance": {icon:"🟣",color:"#a855f7"},
  "Bloomberg":     {icon:"⚫",color:"#c8c8c8"},
  "CoinDesk":      {icon:"🟡",color:"#ffa726"},
  "CoinGecko":     {icon:"🟢",color:"#00e5a0"},
  "Seeking Alpha": {icon:"🔵",color:"#0099ff"},
};

// ─── DETAIL PANEL ─────────────────────────────────────────────────────────────
function DetailPanel({ asset, exchange, onClose }) {
  const [tab, setTab]=useState("ta");
  if (!asset) return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100%",color:G.muted,textAlign:"center",padding:40}}>
      <div style={{fontSize:52,marginBottom:20,filter:"drop-shadow(0 0 20px rgba(0,229,160,.3))"}}>📊</div>
      <div style={{fontWeight:800,fontSize:16,color:G.text,marginBottom:10}}>Select an asset</div>
      <div style={{fontSize:12,lineHeight:1.8,maxWidth:220}}>Click any row to view TA, fundamentals, live news & trade signals</div>
    </div>
  );

  const {ta,fa,spark,price,change,venues=[],realNews=[],newsScore=0,newsCount=0,type,sector,commodity}=asset;
  const col=assetColor(asset.symbol);
  const isLong=ta.signal==="BUY", isShort=ta.signal==="SHORT"||ta.signal==="SELL";
  const tradeColor=isLong?G.accent:isShort?G.danger:G.warn;
  const tradeDir=isLong?"⬆ LONG":isShort?"⬇ SHORT":"⏸ WAIT";
  const sl=price*(isLong?0.945:1.058), tp=price*(isLong?1.145:0.855);

  const assetType = commodity ? "🏅 Commodity" : type==="crypto" ? "🔷 Crypto" : "📈 Stock";

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",overflow:"hidden"}}>
      {/* Header */}
      <div style={{padding:"18px 18px 14px",borderBottom:`1px solid ${G.border}`,background:"rgba(0,0,0,.2)",backdropFilter:"blur(20px)"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
          <div style={{display:"flex",gap:12,alignItems:"center"}}>
            <div style={{width:42,height:42,borderRadius:12,background:`linear-gradient(135deg,${col}22,${col}44)`,color:col,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,fontSize:14,flexShrink:0,border:`1px solid ${col}44`,boxShadow:`0 0 16px ${col}33`}}>
              {asset.symbol.slice(0,2)}
            </div>
            <div>
              <div style={{fontWeight:800,fontSize:15}}>{asset.name}</div>
              <div style={{fontSize:11,color:G.muted,fontFamily:G.mono,marginTop:2}}>{asset.symbol} · {assetType}</div>
            </div>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,.06)",border:`1px solid ${G.border}`,color:G.muted,cursor:"pointer",fontSize:14,padding:"4px 8px",borderRadius:8,backdropFilter:"blur(8px)"}}>✕</button>
        </div>
        <div style={{fontSize:28,fontWeight:900,fontFamily:G.mono,margin:"12px 0 6px",textShadow:`0 0 20px ${col}55`}}>{fmtPrice(price)}</div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          <span style={{fontSize:12,fontFamily:G.mono,fontWeight:700,padding:"3px 9px",borderRadius:6,background:change>=0?"rgba(0,229,160,.1)":"rgba(255,69,96,.1)",color:change>=0?G.accent:G.danger,border:`1px solid ${change>=0?"rgba(0,229,160,.2)":"rgba(255,69,96,.2)"}`}}>{fmtPct(change)} 24h</span>
          <SignalBadge signal={ta.signal}/>
          {newsCount>0&&<span style={{fontSize:10,color:G.blue,background:"rgba(0,153,255,.1)",border:"1px solid rgba(0,153,255,.2)",padding:"2px 8px",borderRadius:6,fontWeight:700}}>📰 {newsCount} news</span>}
          {newsScore!==0&&<span style={{fontSize:10,fontWeight:700,color:newsScore>0?G.accent:G.danger}}>{newsScore>0?"▲":"▼"} {newsScore>0?"+":""}{newsScore}</span>}
        </div>
        <div style={{margin:"10px 0 6px"}}><Spark pts={spark} change={change}/></div>
        <div style={{fontSize:11,color:G.muted}}>Trade on: <span style={{color:G.text}}>{venues.join(" · ")}</span></div>
      </div>

      {/* Tabs */}
      <div style={{display:"flex",borderBottom:`1px solid ${G.border}`,background:"rgba(0,0,0,.15)"}}>
        {[["ta","Technical"],["fa","Fundamental"],["news","News"]].map(([id,lbl])=>(
          <button key={id} onClick={()=>setTab(id)} style={{flex:1,padding:"10px 4px",fontSize:11,fontWeight:700,textAlign:"center",letterSpacing:.5,textTransform:"uppercase",cursor:"pointer",background:tab===id?"rgba(0,229,160,.06)":"none",border:"none",borderBottom:`2px solid ${tab===id?G.accent:"transparent"}`,color:tab===id?G.accent:G.muted,transition:"all .2s",fontFamily:G.font}}>
            {lbl}{id==="news"&&newsCount>0&&<span style={{marginLeft:5,fontSize:10,background:"rgba(0,153,255,.2)",color:G.blue,padding:"1px 5px",borderRadius:8}}>{newsCount}</span>}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{flex:1,overflowY:"auto",padding:"14px 18px"}}>
        {tab==="ta"&&(
          <div>
            {[
              {label:"RSI (14)",val:ta.rsi,note:ta.rsi<35?"OVERSOLD":ta.rsi>68?"OVERBOUGHT":"NEUTRAL",nc:ta.rsi<35?G.accent:ta.rsi>68?G.danger:G.warn},
              {label:"MACD",val:ta.macd,note:ta.macd>0?"BULLISH":"BEARISH",nc:ta.macd>0?G.accent:G.danger},
              {label:"Stochastic %K",val:ta.stoch,note:ta.stoch<25?"OVERSOLD":ta.stoch>75?"OVERBOUGHT":"NEUTRAL",nc:ta.stoch<25?G.accent:ta.stoch>75?G.danger:G.warn},
              {label:"EMA 50",val:"$"+parseFloat(ta.ema50).toLocaleString(),note:parseFloat(ta.ema50)<price?"BELOW":"ABOVE",nc:parseFloat(ta.ema50)<price?G.accent:G.danger},
              {label:"EMA 200",val:"$"+parseFloat(ta.ema200).toLocaleString(),note:parseFloat(ta.ema200)<price?"BELOW":"ABOVE",nc:parseFloat(ta.ema200)<price?G.accent:G.danger},
              {label:"ADX (Trend Str.)",val:ta.adx,note:ta.adx>40?"STRONG":ta.adx>25?"MODERATE":"WEAK",nc:ta.adx>40?G.accent:ta.adx>25?G.warn:G.muted},
              {label:"ATR (Volatility)",val:"$"+ta.atr},
              {label:"Bollinger Band",val:ta.bb},
              {label:"Williams %R",val:ta.williamsR},
              {label:"CCI",val:ta.cci},
              {label:"OBV Trend",val:ta.obv,note:ta.obv,nc:ta.obv==="Increasing"?G.accent:ta.obv==="Decreasing"?G.danger:G.muted},
              {label:"Volume Profile",val:ta.vol},
              {label:"News Signal Score",val:ta.newsScore,note:ta.newsScore>0?"BULLISH":ta.newsScore<0?"BEARISH":"NEUTRAL",nc:ta.newsScore>0?G.accent:ta.newsScore<0?G.danger:G.muted},
            ].map((row,i)=>(
              <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"9px 0",borderBottom:`1px solid ${G.border}`}}>
                <span style={{fontSize:12,color:G.muted}}>{row.label}</span>
                <span style={{fontSize:12,fontFamily:G.mono,fontWeight:600,display:"flex",gap:8,alignItems:"center"}}>
                  {String(row.val)}
                  {row.note&&<span style={{fontSize:10,color:row.nc,fontWeight:800}}>{row.note}</span>}
                </span>
              </div>
            ))}
          </div>
        )}
        {tab==="fa"&&(
          <div>
            {Object.entries(fa).map(([k,v],i)=>(
              <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"9px 0",borderBottom:`1px solid ${G.border}`}}>
                <span style={{fontSize:12,color:G.muted}}>{k}</span>
                <span style={{fontSize:12,fontFamily:G.mono,fontWeight:600}}>{String(v)}</span>
              </div>
            ))}
          </div>
        )}
        {tab==="news"&&(
          <div>
            {realNews.length>0?realNews.map((n,i)=>{
              const sm=SRC[n.source]||{icon:"📰",color:G.muted};
              return (
                <a key={i} href={n.link||"#"} target="_blank" rel="noopener noreferrer" style={{display:"block",textDecoration:"none",padding:"11px 0",borderBottom:`1px solid ${G.border}`}}>
                  <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:6}}>
                    <span style={{fontSize:14}}>{sm.icon}</span>
                    <span style={{fontSize:10,fontWeight:700,color:sm.color}}>{n.source}</span>
                    <span style={{fontSize:10,color:G.muted,marginLeft:"auto",fontFamily:G.mono}}>{typeof n.time==="string"?n.time:timeAgo(n.time)}</span>
                  </div>
                  <div style={{fontSize:12,color:G.text,lineHeight:1.6,marginBottom:6}}>{n.headline}</div>
                  {n.sentiment&&<SentPill label={n.sentiment.label} color={n.sentiment.color} bg={n.sentiment.bg}/>}
                </a>
              );
            }):(
              <div style={{padding:"40px 0",textAlign:"center",color:G.muted,fontSize:12,lineHeight:1.9}}>
                <div style={{fontSize:32,marginBottom:14}}>📰</div>
                No news matched for <strong style={{color:G.text}}>{asset.symbol}</strong> yet.<br/>
                Refreshes every 5 min from Reuters, Bloomberg,<br/>CoinDesk, Yahoo Finance, CoinGecko & Seeking Alpha.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Trade Action */}
      <div style={{padding:"14px 18px",borderTop:`1px solid ${G.border}`,background:"rgba(0,0,0,.3)",backdropFilter:"blur(20px)",flexShrink:0}}>
        <div style={{padding:"12px 14px",borderRadius:12,border:`1px solid ${tradeColor}30`,background:`linear-gradient(135deg,${tradeColor}08,${tradeColor}04)`,textAlign:"center",marginBottom:12,backdropFilter:"blur(12px)",boxShadow:`inset 0 1px 0 ${tradeColor}20`}}>
          <div style={{fontSize:20,fontWeight:900,color:tradeColor,marginBottom:4,textShadow:`0 0 12px ${tradeColor}88`}}>{tradeDir}</div>
          <div style={{fontSize:11,color:G.muted,lineHeight:1.6}}>RSI {ta.rsi} · MACD {ta.macd>0?"+":""}{ta.macd} · {Math.round(ta.confidence)}% confidence · News {ta.newsScore>=0?"+":""}{ta.newsScore}</div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:6,marginBottom:12}}>
          {[["Entry",fmtPrice(price),G.blue],["Stop Loss",fmtPrice(sl),G.danger],["Take Profit",fmtPrice(tp),G.accent],["R/R","1:2.6",G.warn]].map(([lbl,val,c],i)=>(
            <GlassCard key={i} style={{padding:"8px 6px",textAlign:"center"}}>
              <div style={{fontSize:9,color:G.muted,textTransform:"uppercase",letterSpacing:.5,marginBottom:3}}>{lbl}</div>
              <div style={{fontSize:11,fontWeight:800,fontFamily:G.mono,color:c}}>{val}</div>
            </GlassCard>
          ))}
        </div>
        {(isLong||isShort)?(
          <button
            style={{width:"100%",padding:12,borderRadius:10,border:"none",fontWeight:800,fontSize:13,cursor:"pointer",background:isLong?`linear-gradient(135deg,${G.accent},#00c4b0)`:`linear-gradient(135deg,${G.danger},#e0002b)`,color:isLong?"#000":"#fff",fontFamily:G.font,letterSpacing:.3,boxShadow:isLong?G.glowGreen:G.glowPurple,transition:"all .2s"}}
            onClick={()=>alert(exchange?`Order submitted: ${ta.signal} ${asset.symbol} on ${exchange.name}`:"Connect an exchange first to execute trades.")}
          >
            {exchange?`${isLong?"LONG":"SHORT"} ${asset.symbol} on ${exchange.name} ↗`:`${isLong?"LONG":"SHORT"} ${asset.symbol} — Connect Exchange`}
          </button>
        ):(
          <button style={{width:"100%",padding:12,borderRadius:10,border:`1px solid ${G.warn}44`,fontWeight:800,fontSize:13,background:`rgba(255,167,38,.06)`,color:G.warn,fontFamily:G.font,cursor:"default",backdropFilter:"blur(8px)"}}>
            ⏸ Monitor — Wait for Clearer Signal
          </button>
        )}
      </div>
    </div>
  );
}

// ─── NEWS FEED ────────────────────────────────────────────────────────────────
function NewsFeedView({ newsAlerts, assets, onSelectAsset, newsLoading, lastNewsRefresh }) {
  const [srcFilter,setSrcFilter]=useState("All");
  const [sentFilter,setSentFilter]=useState("All");
  const SOURCES=["All","Reuters","Yahoo Finance","Bloomberg","CoinDesk","CoinGecko","Seeking Alpha"];
  const SENTS=["All","Positive","Negative","Neutral"];
  let list=newsAlerts;
  if(srcFilter!=="All")  list=list.filter(a=>a.source===srcFilter);
  if(sentFilter!=="All") list=list.filter(a=>a.sentiment?.label===sentFilter);

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",overflow:"hidden"}}>
      <div style={{padding:"14px 24px 12px",...glassPanel(),flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:12}}>
          <div style={{fontWeight:800,fontSize:16}}>📰 Live News Feed</div>
          {newsLoading&&<span style={{fontSize:11,color:G.blue,display:"flex",alignItems:"center",gap:6}}><GlowDot color={G.blue} size={6}/> Scanning 6 sources...</span>}
          {!newsLoading&&lastNewsRefresh&&<span style={{fontSize:11,color:G.muted,fontFamily:G.mono}}>Updated {lastNewsRefresh.toLocaleTimeString()}</span>}
          <span style={{marginLeft:"auto",fontSize:12,color:G.muted}}>{list.length} articles matched</span>
        </div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:8}}>
          {SOURCES.map(s=>{
            const sm=SRC[s]||{};
            return <button key={s} onClick={()=>setSrcFilter(s)} style={{fontSize:11,padding:"4px 12px",borderRadius:20,border:`1px solid ${srcFilter===s?G.accent:G.border}`,background:srcFilter===s?"rgba(0,229,160,.1)":"rgba(255,255,255,.03)",color:srcFilter===s?G.accent:G.muted,cursor:"pointer",fontWeight:600,fontFamily:G.font,backdropFilter:"blur(8px)",display:"flex",alignItems:"center",gap:4,transition:"all .15s"}}>
              {s!=="All"&&<span>{sm.icon}</span>}{s==="All"?"All Sources":s.split(" ")[0]}
            </button>;
          })}
        </div>
        <div style={{display:"flex",gap:6}}>
          {SENTS.map(s=><button key={s} onClick={()=>setSentFilter(s)} style={{fontSize:11,padding:"3px 12px",borderRadius:20,border:`1px solid ${sentFilter===s?G.blue:G.border}`,background:sentFilter===s?"rgba(0,153,255,.1)":"rgba(255,255,255,.03)",color:sentFilter===s?G.blue:G.muted,cursor:"pointer",fontWeight:600,fontFamily:G.font,backdropFilter:"blur(8px)",transition:"all .15s"}}>
            {s==="Positive"?"🟢":s==="Negative"?"🔴":s==="Neutral"?"🟡":""} {s}
          </button>)}
        </div>
      </div>
      <div style={{flex:1,overflowY:"auto"}}>
        {newsLoading&&list.length===0?(
          <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:300,gap:16,color:G.muted}}>
            <GlowDot color={G.accent} size={14}/>
            <div style={{fontSize:13,lineHeight:1.8,textAlign:"center"}}>Fetching live news from Reuters, Yahoo Finance,<br/>Bloomberg, CoinDesk, CoinGecko & Seeking Alpha...</div>
          </div>
        ):list.length===0?(
          <div style={{padding:40,textAlign:"center",color:G.muted,fontSize:13}}>No articles match this filter</div>
        ):(
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(340px,1fr))"}}>
            {list.map((article,i)=>{
              const sm=SRC[article.source]||{icon:"📰",color:G.muted};
              return (
                <GlassCard key={i} hover style={{padding:"14px 18px",borderRadius:0,border:"none",borderBottom:`1px solid ${G.border}`,borderRight:`1px solid ${G.border}`}} onClick={()=>{const a=assets.find(x=>article.matchedAssets.includes(x.symbol));if(a)onSelectAsset(a);}}>
                  <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:8}}>
                    <span style={{fontSize:15}}>{sm.icon}</span>
                    <span style={{fontSize:10,fontWeight:700,color:sm.color}}>{article.source}</span>
                    <span style={{fontSize:10,color:G.muted,marginLeft:"auto",fontFamily:G.mono}}>{timeAgo(article.pubDate)}</span>
                  </div>
                  <a href={article.link||"#"} target="_blank" rel="noopener noreferrer" onClick={e=>e.stopPropagation()} style={{fontSize:13,color:G.text,fontWeight:600,lineHeight:1.6,marginBottom:8,display:"block",textDecoration:"none"}}>
                    {article.title}
                  </a>
                  {article.description&&<div style={{fontSize:11,color:G.muted,lineHeight:1.6,marginBottom:8}}>{article.description.slice(0,120)}{article.description.length>120?"...":""}</div>}
                  <div style={{display:"flex",gap:5,flexWrap:"wrap",alignItems:"center"}}>
                    {article.sentiment&&<SentPill label={article.sentiment.label} color={article.sentiment.color} bg={article.sentiment.bg}/>}
                    {article.matchedAssets.slice(0,5).map(sym=>{
                      const c=assetColor(sym);
                      return <span key={sym} onClick={e=>{e.stopPropagation();const a=assets.find(x=>x.symbol===sym);if(a)onSelectAsset(a);}} style={{fontSize:10,fontWeight:800,padding:"2px 7px",borderRadius:4,background:c+"18",color:c,cursor:"pointer",border:`1px solid ${c}30`,backdropFilter:"blur(4px)"}}>
                        {sym}
                      </span>;
                    })}
                    {article.matchedAssets.length>5&&<span style={{fontSize:10,color:G.muted}}>+{article.matchedAssets.length-5}</span>}
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── EXCHANGE MODAL ───────────────────────────────────────────────────────────
const EXCHANGES=[
  {id:"binance",name:"Binance",icon:"🟡",desc:"Spot + Futures"},
  {id:"coinbase",name:"Coinbase Pro",icon:"🔵",desc:"Spot trading"},
  {id:"bybit",name:"Bybit",icon:"🟠",desc:"Derivatives"},
  {id:"kucoin",name:"KuCoin",icon:"🟢",desc:"Spot + Margin"},
  {id:"ibkr",name:"IBKR",icon:"🔴",desc:"Global Stocks"},
  {id:"alpaca",name:"Alpaca",icon:"🦙",desc:"Stocks + Crypto API"},
  {id:"custom",name:"Custom API",icon:"⚙️",desc:"Any Exchange"},
];

function ExchangeModal({ onConnect, onClose }) {
  const [sel,setSel]=useState(null);
  const [key,setKey]=useState("");
  const [secret,setSecret]=useState("");
  const [url,setUrl]=useState("");
  const [busy,setBusy]=useState(false);
  const inp={width:"100%",background:"rgba(255,255,255,.04)",border:`1px solid ${G.border}`,color:G.text,padding:"10px 14px",borderRadius:10,fontSize:13,fontFamily:G.mono,outline:"none",marginBottom:8,backdropFilter:"blur(8px)"};
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.75)",backdropFilter:"blur(12px)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div style={{...glassBox(),padding:28,width:520,maxWidth:"92vw",boxShadow:"0 24px 80px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.08)"}}>
        <div style={{fontWeight:900,fontSize:22,marginBottom:6}}>Connect Exchange</div>
        <div style={{fontSize:13,color:G.muted,marginBottom:24}}>Plug Elene into your exchange to enable automated order execution.</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:22}}>
          {EXCHANGES.map(ex=>(
            <GlassCard key={ex.id} hover onClick={()=>setSel(ex)} style={{padding:"12px 14px",border:`1px solid ${sel?.id===ex.id?G.accent:G.border}`,boxShadow:sel?.id===ex.id?G.glowGreen:"none"}}>
              <div style={{display:"flex",gap:10,alignItems:"center"}}>
                <span style={{fontSize:22}}>{ex.icon}</span>
                <div><div style={{fontWeight:700,fontSize:13}}>{ex.name}</div><div style={{fontSize:11,color:G.muted,marginTop:1}}>{ex.desc}</div></div>
              </div>
            </GlassCard>
          ))}
        </div>
        {sel&&(
          <div style={{marginBottom:16}}>
            <div style={{fontSize:12,color:G.muted,fontWeight:700,marginBottom:8}}>API Credentials — {sel.name}</div>
            <input style={inp} placeholder="API Key" type="password" value={key} onChange={e=>setKey(e.target.value)}/>
            <input style={inp} placeholder="API Secret" type="password" value={secret} onChange={e=>setSecret(e.target.value)}/>
            {sel.id==="custom"&&<input style={inp} placeholder="Base URL (e.g. https://api.exchange.com)" value={url} onChange={e=>setUrl(e.target.value)}/>}
          </div>
        )}
        <div style={{display:"flex",gap:10}}>
          <button onClick={onClose} style={{flex:1,padding:11,borderRadius:10,background:"rgba(255,255,255,.04)",border:`1px solid ${G.border}`,color:G.muted,fontSize:13,cursor:"pointer",fontFamily:G.font,backdropFilter:"blur(8px)"}}>Cancel</button>
          <button onClick={async()=>{if(!sel||!key||!secret)return;setBusy(true);await new Promise(r=>setTimeout(r,1100));setBusy(false);onConnect({...sel});}} style={{flex:1,padding:11,borderRadius:10,background:"linear-gradient(135deg,#00e5a0,#00c4b0)",color:"#000",fontWeight:800,fontSize:13,cursor:"pointer",border:"none",fontFamily:G.font,boxShadow:G.glowGreen}}>
            {busy?"Authenticating...":"Connect & Authenticate"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const {assets,newsAlerts,newsLoading,priceLoading,newsError,scanStatus,progress,lastNewsRefresh,lastPriceRefresh,exchange,setExchange,refresh}=useElene();
  const [selected,setSelected]=useState(null);
  const [tab,setTab]=useState("all");
  const [sort,setSort]=useState("change");
  const [view,setView]=useState("scanner");
  const [showExchange,setShowExchange]=useState(false);
  const [toast,setToast]=useState(null);
  const toastRef=useRef(null);

  const showToast=useCallback(msg=>{setToast(msg);clearTimeout(toastRef.current);toastRef.current=setTimeout(()=>setToast(null),3500);},[]);
  const handleSelectAsset=useCallback(a=>{setSelected(a);setView("scanner");},[]);

  const counts={
    all:assets.length,
    crypto:assets.filter(a=>a.type==="crypto").length,
    stocks:assets.filter(a=>a.type==="stock"&&!a.commodity).length,
    metals:assets.filter(a=>a.commodity).length,
    buy:assets.filter(a=>a.ta?.signal==="BUY").length,
    short:assets.filter(a=>a.ta?.signal==="SHORT").length,
  };

  const filtered=(()=>{
    let list=[...assets];
    if(tab==="crypto")  list=list.filter(a=>a.type==="crypto");
    else if(tab==="stocks") list=list.filter(a=>a.type==="stock"&&!a.commodity);
    else if(tab==="metals") list=list.filter(a=>a.commodity);
    else if(tab==="buy")    list=list.filter(a=>a.ta?.signal==="BUY");
    else if(tab==="short")  list=list.filter(a=>a.ta?.signal==="SHORT");
    if(sort==="change")      list.sort((a,b)=>Math.abs(b.change)-Math.abs(a.change));
    else if(sort==="confidence") list.sort((a,b)=>(b.ta?.confidence||0)-(a.ta?.confidence||0));
    else if(sort==="news")   list.sort((a,b)=>Math.abs(b.newsScore||0)-Math.abs(a.newsScore||0));
    else if(sort==="price")  list.sort((a,b)=>b.price-a.price);
    return list;
  })();

  return (
    <div style={{background:G.bgPage,color:G.text,minHeight:"100vh",fontFamily:G.font,display:"flex",flexDirection:"column",height:"100vh",overflow:"hidden",position:"relative"}}>

      {/* Ambient orbs */}
      <div style={{position:"fixed",top:"-20%",left:"-10%",width:600,height:600,borderRadius:"50%",background:"radial-gradient(circle,rgba(0,229,160,.06) 0%,transparent 70%)",pointerEvents:"none",zIndex:0}}/>
      <div style={{position:"fixed",top:"30%",right:"-15%",width:700,height:700,borderRadius:"50%",background:"radial-gradient(circle,rgba(0,153,255,.05) 0%,transparent 70%)",pointerEvents:"none",zIndex:0}}/>
      <div style={{position:"fixed",bottom:"-20%",left:"30%",width:500,height:500,borderRadius:"50%",background:"radial-gradient(circle,rgba(168,85,247,.04) 0%,transparent 70%)",pointerEvents:"none",zIndex:0}}/>

      {/* Grid background */}
      <div style={{position:"fixed",inset:0,backgroundImage:"linear-gradient(rgba(255,255,255,.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.025) 1px,transparent 1px)",backgroundSize:"48px 48px",pointerEvents:"none",zIndex:0}}/>

      <div style={{position:"relative",zIndex:1,display:"flex",flexDirection:"column",height:"100vh"}}>

        {/* ── HEADER ── */}
        <header style={{...glassPanel(),display:"flex",alignItems:"center",justifyContent:"space-between",padding:"13px 24px",flexShrink:0,boxShadow:"0 1px 0 rgba(255,255,255,.06), 0 4px 24px rgba(0,0,0,.4)"}}>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <div style={{width:36,height:36,borderRadius:10,background:"linear-gradient(135deg,#00e5a0,#0099ff)",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,fontSize:18,color:"#000",boxShadow:"0 4px 16px rgba(0,229,160,.4), 0 0 0 1px rgba(0,229,160,.2)"}}>E</div>
            <div style={{fontWeight:900,fontSize:22,letterSpacing:-.5}}>EL<span style={{color:G.accent,textShadow:G.glowGreen}}>ENE</span></div>
            <div style={{fontSize:10,fontWeight:700,letterSpacing:1,textTransform:"uppercase",background:"rgba(0,229,160,.08)",color:G.accent,border:"1px solid rgba(0,229,160,.2)",padding:"3px 10px",borderRadius:20,backdropFilter:"blur(8px)"}}>Alpha v1.0</div>
          </div>
          <div style={{display:"flex",gap:4}}>
            {[["scanner","📡 Scanner"],["news","📰 News Feed"]].map(([id,lbl])=>(
              <button key={id} onClick={()=>setView(id)} style={{padding:"7px 18px",borderRadius:10,fontSize:13,fontWeight:700,cursor:"pointer",background:view===id?"rgba(0,229,160,.1)":"rgba(255,255,255,.04)",border:`1px solid ${view===id?G.accent:G.border}`,color:view===id?G.accent:G.muted,fontFamily:G.font,transition:"all .2s",backdropFilter:"blur(8px)",display:"flex",alignItems:"center",gap:7}}>
                {lbl}{id==="news"&&newsAlerts.length>0&&<span style={{fontSize:10,background:"rgba(0,153,255,.2)",color:G.blue,padding:"1px 7px",borderRadius:10,fontFamily:G.mono}}>{newsAlerts.length}</span>}
              </button>
            ))}
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{fontSize:11,color:G.muted,fontFamily:G.mono,display:"flex",alignItems:"center",gap:7}}>
              <GlowDot color={newsLoading?G.blue:G.accent} size={7}/>
              {newsLoading?"Scanning feeds...":lastNewsRefresh?`News: ${lastNewsRefresh.toLocaleTimeString()}`:"Loading..."}
            </div>
            <button onClick={refresh} style={{background:"rgba(255,255,255,.05)",border:`1px solid ${G.border}`,color:G.text,padding:"7px 14px",borderRadius:8,fontSize:12,cursor:"pointer",fontFamily:G.font,backdropFilter:"blur(8px)",transition:"all .15s"}}>
              {priceLoading?"⟳...":"⟳ Refresh"}
            </button>
            <button onClick={()=>setShowExchange(true)} style={{background:exchange?"rgba(0,229,160,.1)":"linear-gradient(135deg,#00e5a0,#00c4b0)",color:exchange?G.accent:"#000",padding:"7px 16px",borderRadius:8,fontSize:12,fontWeight:800,cursor:"pointer",border:exchange?`1px solid ${G.accent}`:"none",fontFamily:G.font,boxShadow:exchange?G.glowGreen:G.glowGreen,backdropFilter:exchange?"blur(8px)":"none",transition:"all .2s"}}>
              {exchange?`✓ ${exchange.name}`:"⚡ Connect Exchange"}
            </button>
          </div>
        </header>

        {/* ── METRICS BAR ── */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:10,padding:"10px 24px",...glassPanel({borderBottom:`1px solid ${G.border}`})}}>
          {[
            {label:"Total Assets",    val:counts.all,         sub:"Crypto + stocks + metals",  col:G.text},
            {label:"Crypto Tokens",   val:counts.crypto,      sub:"Top 100 by market cap",     col:"#0099ff"},
            {label:"Stocks",          val:counts.stocks,      sub:"Global equities",            col:"#a855f7"},
            {label:"Metals & Commod.",val:counts.metals,      sub:"Gold, Silver, Oil & more",  col:"#ffa726"},
            {label:"Buy Signals",     val:counts.buy,         sub:"High confidence longs",     col:G.accent},
            {label:"Short Signals",   val:counts.short,       sub:"Active short setups",       col:G.danger},
          ].map((m,i)=>(
            <GlassCard key={i} style={{padding:"10px 12px"}}>
              <div style={{fontSize:9,color:G.muted,textTransform:"uppercase",letterSpacing:.9,marginBottom:4}}>{m.label}</div>
              <div style={{fontSize:20,fontWeight:900,fontFamily:G.mono,color:m.col,lineHeight:1.1,textShadow:`0 0 12px ${m.col}55`}}>{m.val}</div>
              <div style={{fontSize:10,color:G.muted,marginTop:3}}>{m.sub}</div>
            </GlassCard>
          ))}
        </div>

        {/* PROGRESS + STATUS */}
        <div style={{height:2,background:"rgba(255,255,255,.04)",flexShrink:0}}>
          <div style={{height:"100%",background:`linear-gradient(90deg,${G.accent},${G.blue})`,width:progress+"%",transition:"width .4s",boxShadow:`0 0 8px ${G.accent}88`}}/>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8,padding:"6px 24px",background:"rgba(0,229,160,.03)",borderBottom:"1px solid rgba(0,229,160,.08)",fontSize:11,color:newsError?G.warn:G.accent,fontFamily:G.mono,flexShrink:0}}>
          <span style={{fontSize:8}}>●</span><span>{scanStatus}</span>
          <span style={{marginLeft:"auto",color:G.muted,fontSize:10}}>🔴 Reuters · 🟣 Yahoo Finance · ⚫ Bloomberg · 🟡 CoinDesk · 🟢 CoinGecko · 🔵 Seeking Alpha</span>
        </div>

        {/* ── MAIN ── */}
        {view==="scanner"?(
          <div style={{display:"flex",flex:1,overflow:"hidden"}}>
            {/* TABLE */}
            <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
              {/* Tab + sort bar */}
              <div style={{display:"flex",padding:"0 24px",...glassPanel({borderBottom:`1px solid ${G.border}`}),alignItems:"center",flexShrink:0}}>
                {[["all","All"],["crypto","🔷 Crypto"],["stocks","📈 Stocks"],["metals","🏅 Metals"],["buy","Buy"],["short","Short"]].map(([id,lbl])=>(
                  <button key={id} onClick={()=>setTab(id)} style={{padding:"10px 14px",fontSize:12,fontWeight:700,cursor:"pointer",background:"none",border:"none",borderBottom:`2px solid ${tab===id?G.accent:"transparent"}`,color:tab===id?G.accent:G.muted,display:"flex",alignItems:"center",gap:5,fontFamily:G.font,transition:"all .15s",flexShrink:0}}>
                    {lbl}
                    <span style={{fontSize:10,fontFamily:G.mono,background:tab===id?"rgba(0,229,160,.12)":"rgba(255,255,255,.04)",color:tab===id?G.accent:G.muted,padding:"1px 7px",borderRadius:10,backdropFilter:"blur(4px)"}}>{counts[id]||counts.all}</span>
                  </button>
                ))}
                <div style={{flex:1}}/>
                <span style={{fontSize:11,color:G.muted,marginRight:8}}>Sort:</span>
                {[["change","Movers"],["confidence","Confidence"],["news","News Signal"],["price","Price"]].map(([id,lbl])=>(
                  <button key={id} onClick={()=>setSort(id)} style={{padding:"5px 11px",borderRadius:16,fontSize:11,fontWeight:700,cursor:"pointer",border:`1px solid ${sort===id?G.accent:G.border}`,background:sort===id?"rgba(0,229,160,.1)":"rgba(255,255,255,.03)",color:sort===id?G.accent:G.muted,fontFamily:G.font,margin:"0 2px",backdropFilter:"blur(6px)",transition:"all .15s"}}>{lbl}</button>
                ))}
              </div>

              {/* Table */}
              <div style={{flex:1,overflowY:"auto",padding:"0 24px"}}>
                {priceLoading&&assets.length===0?(
                  <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:300,color:G.muted,gap:12,fontSize:13}}>
                    <GlowDot/> Loading 200 assets...
                  </div>
                ):(
                  <table style={{width:"100%",borderCollapse:"collapse"}}>
                    <thead>
                      <tr>
                        {["#","Asset","Price","24h","Signal","Confidence","News","Venues"].map((h,i)=>(
                          <th key={i} style={{fontSize:10,fontWeight:700,letterSpacing:1,color:G.muted,textTransform:"uppercase",padding:"9px 10px",textAlign:"left",borderBottom:`1px solid ${G.border}`,position:"sticky",top:0,background:"rgba(7,8,12,.9)",backdropFilter:"blur(12px)",zIndex:5}}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((a,idx)=>{
                        const col=assetColor(a.symbol);
                        const isSel=selected?.id===a.id;
                        const isCommodity=a.commodity;
                        return (
                          <tr key={a.id} onClick={()=>setSelected(a)}
                            style={{borderBottom:`1px solid ${G.border}`,cursor:"pointer",background:isSel?"rgba(0,229,160,.04)":"transparent",borderLeft:`2px solid ${isSel?G.accent:"transparent"}`,transition:"background .12s"}}>
                            <td style={{padding:"9px 10px",fontSize:11,color:G.muted,fontFamily:G.mono,width:36}}>{idx+1}</td>
                            <td style={{padding:"9px 10px"}}>
                              <div style={{display:"flex",alignItems:"center",gap:10}}>
                                <div style={{width:32,height:32,borderRadius:9,background:`linear-gradient(135deg,${col}18,${col}30)`,color:col,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,fontSize:11,flexShrink:0,border:`1px solid ${col}30`,boxShadow:`0 0 8px ${col}22`}}>
                                  {isCommodity?"🏅":a.symbol.slice(0,2)}
                                </div>
                                <div>
                                  <div style={{fontWeight:800,fontSize:13}}>{a.symbol}</div>
                                  <div style={{fontSize:11,color:G.muted}}>{a.name.slice(0,22)}{a.name.length>22?"...":""}</div>
                                </div>
                              </div>
                            </td>
                            <td style={{padding:"9px 10px",fontFamily:G.mono,fontSize:13,fontWeight:600}}>{fmtPrice(a.price)}</td>
                            <td style={{padding:"9px 10px"}}>
                              <span style={{fontSize:12,fontFamily:G.mono,fontWeight:700,padding:"3px 8px",borderRadius:6,background:a.change>=0?"rgba(0,229,160,.1)":"rgba(255,69,96,.1)",color:a.change>=0?G.accent:G.danger,border:`1px solid ${a.change>=0?"rgba(0,229,160,.15)":"rgba(255,69,96,.15)"}`}}>{fmtPct(a.change)}</span>
                            </td>
                            <td style={{padding:"9px 10px"}}><SignalBadge signal={a.ta?.signal||"HOLD"}/></td>
                            <td style={{padding:"9px 10px"}}><ConfBar pct={a.ta?.confidence||50}/></td>
                            <td style={{padding:"9px 10px"}}>
                              {a.newsCount>0
                                ?<span style={{fontSize:11,color:G.blue,fontFamily:G.mono,display:"flex",alignItems:"center",gap:4}}>📰 {a.newsCount}</span>
                                :<span style={{fontSize:11,color:G.muted}}>—</span>}
                            </td>
                            <td style={{padding:"9px 10px",fontSize:11,color:G.muted}}>{(a.venues||[]).slice(0,2).join(", ")}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* DETAIL PANEL */}
            <div style={{width:360,borderLeft:`1px solid ${G.border}`,background:"rgba(8,14,30,.8)",backdropFilter:"blur(24px)",display:"flex",flexDirection:"column",overflow:"hidden",flexShrink:0}}>
              <DetailPanel asset={selected} exchange={exchange} onClose={()=>setSelected(null)}/>
            </div>
          </div>
        ):(
          <div style={{flex:1,overflow:"hidden"}}>
            <NewsFeedView newsAlerts={newsAlerts} assets={assets} onSelectAsset={handleSelectAsset} newsLoading={newsLoading} lastNewsRefresh={lastNewsRefresh}/>
          </div>
        )}
      </div>

      {showExchange&&<ExchangeModal onConnect={ex=>{setExchange(ex);setShowExchange(false);showToast(`✓ Connected to ${ex.name} — Elene can now execute trades`);}} onClose={()=>setShowExchange(false)}/>}

      {toast&&(
        <div style={{position:"fixed",bottom:24,right:24,background:"rgba(12,18,35,.9)",border:`1px solid ${G.accent}`,color:G.accent,padding:"13px 22px",borderRadius:10,fontSize:13,fontWeight:700,zIndex:2000,boxShadow:G.glowGreen,backdropFilter:"blur(16px)"}}>
          {toast}
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        @keyframes pulse{0%,100%{opacity:1;box-shadow:0 0 0 0 rgba(0,229,160,.5)}50%{opacity:.7;box-shadow:0 0 0 6px rgba(0,229,160,0)}}
        ::-webkit-scrollbar{width:4px;height:4px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:rgba(255,255,255,.08);border-radius:2px}
        ::-webkit-scrollbar-thumb:hover{background:rgba(255,255,255,.14)}
        tr:hover td{background:rgba(255,255,255,.018)!important}
        a{color:inherit}
        button{cursor:pointer;transition:opacity .15s}
        button:hover{opacity:.85}
        input::placeholder{color:rgba(255,255,255,.25)}
      `}</style>
    </div>
  );
}
