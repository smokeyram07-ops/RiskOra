import { useState, useEffect, useCallback } from "react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine
} from "recharts";

/* ══════════════════════════════════
   PIP ENGINE
══════════════════════════════════ */
const Pip = {
  size: (pair) => {
    if (!pair) return 0.0001;
    const p = pair.toUpperCase();
    if (p.endsWith("JPY") || p === "XAUUSD" || p === "XAGUSD") return 0.01;
    return 0.0001;
  },
  count: (pair, dir, entry, exit) => {
    const ps = Pip.size(pair);
    const raw = dir === "BUY" ? (exit - entry) / ps : (entry - exit) / ps;
    return Math.round(raw * 10) / 10;
  },
  pl: (pair, dir, entry, exit, lots) => {
    const p = (pair || "").toUpperCase();
    let v;
    if (p.endsWith("USD") || p === "XAUUSD")
      v = lots * 100000 * (dir === "BUY" ? exit - entry : entry - exit);
    else if (p.startsWith("USD"))
      v = lots * 100000 * (dir === "BUY" ? exit - entry : entry - exit) / exit;
    else
      v = Pip.count(pair, dir, entry, exit) * 10 * lots;
    return Math.round(v * 100) / 100;
  },
  lots: (pair, bal, riskPct, slPips) =>
    Math.max(0.01, Math.floor((bal * riskPct / 100) / (slPips * 10) * 100) / 100),
  rrr: (pair, dir, entry, sl, tp) => {
    if (!sl || !tp || !entry) return 0;
    const slP = Math.abs(Pip.count(pair, dir, entry, sl));
    const tpP = Math.abs(Pip.count(pair, dir, entry, tp));
    return slP === 0 ? 0 : Math.round(tpP / slP * 100) / 100;
  }
};

/* ══════════════════════════════════
   CONSTANTS
══════════════════════════════════ */
const PAIRS = ["EURUSD","GBPUSD","USDJPY","AUDUSD","USDCAD","GBPJPY","EURJPY","XAUUSD","USDCHF","NZDUSD","EURGBP","AUDCAD"];
const EMOTIONS = ["CONFIDENT","NEUTRAL","FEARFUL","GREEDY","REVENGE","FOMO","DISCIPLINED","ANXIOUS"];
const STRATS = ["Price Action","Breakout Retest","Trend Following","Scalping","News Trading","Supply & Demand","Elliott Wave"];
const EC = {
  CONFIDENT:"#10b981", NEUTRAL:"#64748b", FEARFUL:"#f97316",
  GREEDY:"#a855f7", REVENGE:"#ef4444", FOMO:"#eab308",
  DISCIPLINED:"#3b82f6", ANXIOUS:"#ec4899"
};

/* ── THEMES ─────────────────────────────────── */
const THEMES = {
  midnight: {
    label:"Midnight Blue", emoji:"🌑",
    bg0:"#060b14", bg1:"#0c1422", bg2:"#111e2e", bg3:"#172540",
    sf:"#182238", sf2:"#1e2d45",
    ac:"#2563eb", ac2:"#06b6d4",
    gn:"#10b981", rd:"#ef4444", gd:"#f59e0b", pu:"#8b5cf6",
    t1:"#e8f0ff", t2:"#8ba4cc", t3:"#3d5070",
    bd:"rgba(100,140,200,0.12)", bd2:"rgba(100,140,200,0.25)",
  },
  obsidian: {
    label:"Obsidian Dark", emoji:"⬛",
    bg0:"#0a0a0a", bg1:"#111111", bg2:"#191919", bg3:"#222222",
    sf:"#1c1c1c", sf2:"#242424",
    ac:"#6366f1", ac2:"#a78bfa",
    gn:"#22c55e", rd:"#f43f5e", gd:"#fb923c", pu:"#c084fc",
    t1:"#f1f5f9", t2:"#94a3b8", t3:"#475569",
    bd:"rgba(148,163,184,0.1)", bd2:"rgba(148,163,184,0.22)",
  },
  forest: {
    label:"Forest Green", emoji:"🌲",
    bg0:"#0a1209", bg1:"#0f1c0e", bg2:"#152b13", bg3:"#1a3318",
    sf:"#1c3620", sf2:"#224229",
    ac:"#16a34a", ac2:"#4ade80",
    gn:"#22c55e", rd:"#f87171", gd:"#fbbf24", pu:"#a78bfa",
    t1:"#ecfdf5", t2:"#86efac", t3:"#166534",
    bd:"rgba(74,222,128,0.12)", bd2:"rgba(74,222,128,0.25)",
  },
  crimson: {
    label:"Crimson Trader", emoji:"🔴",
    bg0:"#120608", bg1:"#1c0a0e", bg2:"#2a0f14", bg3:"#35141a",
    sf:"#3d1820", sf2:"#4a1e28",
    ac:"#e11d48", ac2:"#fb7185",
    gn:"#10b981", rd:"#f43f5e", gd:"#f59e0b", pu:"#c084fc",
    t1:"#fff1f2", t2:"#fda4af", t3:"#9f1239",
    bd:"rgba(251,113,133,0.12)", bd2:"rgba(251,113,133,0.25)",
  },
  gold: {
    label:"Golden Terminal", emoji:"🏆",
    bg0:"#0d0b07", bg1:"#161209", bg2:"#1f1a0d", bg3:"#282111",
    sf:"#2e2510", sf2:"#362c14",
    ac:"#d97706", ac2:"#fbbf24",
    gn:"#10b981", rd:"#ef4444", gd:"#f59e0b", pu:"#a78bfa",
    t1:"#fffbeb", t2:"#fcd34d", t3:"#78350f",
    bd:"rgba(251,191,36,0.12)", bd2:"rgba(251,191,36,0.25)",
  },
  arctic: {
    label:"Arctic White", emoji:"❄️",
    bg0:"#f0f4f8", bg1:"#e2e8f0", bg2:"#cbd5e1", bg3:"#b8c8da",
    sf:"#dde6f0", sf2:"#cdd8e8",
    ac:"#2563eb", ac2:"#0891b2",
    gn:"#059669", rd:"#dc2626", gd:"#d97706", pu:"#7c3aed",
    t1:"#0f172a", t2:"#334155", t3:"#64748b",
    bd:"rgba(30,41,59,0.12)", bd2:"rgba(30,41,59,0.25)",
  },
};

const buildThemeCSS = (th) => `
  --bg0:${th.bg0};--bg1:${th.bg1};--bg2:${th.bg2};--bg3:${th.bg3};
  --sf:${th.sf};--sf2:${th.sf2};
  --ac:${th.ac};--ac2:${th.ac2};
  --acd:${th.ac}26;
  --gn:${th.gn};--gnd:${th.gn}1f;
  --rd:${th.rd};--rdd:${th.rd}1f;
  --gd:${th.gd};--gdd:${th.gd}1f;
  --pu:${th.pu};--pud:${th.pu}1f;
  --t1:${th.t1};--t2:${th.t2};--t3:${th.t3};
  --bd:${th.bd};--bd2:${th.bd2};
`;

const SEED = [
  { id:"t1",pair:"EURUSD",dir:"BUY",lots:0.5,entry:1.09200,exit:1.09650,sl:1.09000,tp:1.09800,openTime:"2024-01-08T09:30",closeTime:"2024-01-08T14:20",status:"CLOSED",pips:45,profit:225,rrr:2.25,emotion:"CONFIDENT",strategy:"Price Action",notes:"Strong H4 bullish engulfing at key demand zone. Clean structure. Perfect retest entry.",tags:"H4,breakout,london" },
  { id:"t2",pair:"GBPUSD",dir:"SELL",lots:0.3,entry:1.27500,exit:1.27200,sl:1.27700,tp:1.26900,openTime:"2024-01-09T10:00",closeTime:"2024-01-09T16:45",status:"CLOSED",pips:30,profit:90,rrr:1.5,emotion:"CONFIDENT",strategy:"Supply & Demand",notes:"Bearish rejection at weekly supply zone. Strong imbalance above.",tags:"supply,weekly" },
  { id:"t3",pair:"USDJPY",dir:"BUY",lots:0.4,entry:148.200,exit:147.900,sl:147.800,tp:149.000,openTime:"2024-01-10T08:15",closeTime:"2024-01-10T11:30",status:"CLOSED",pips:-30,profit:-120,rrr:2.0,emotion:"FEARFUL",strategy:"Trend Following",notes:"Stopped out. USD weakened on surprise CPI. Should have waited for NY open. Big lesson.",tags:"news,mistake" },
  { id:"t4",pair:"XAUUSD",dir:"BUY",lots:0.1,entry:2020.50,exit:2038.00,sl:2012.00,tp:2045.00,openTime:"2024-01-11T07:00",closeTime:"2024-01-11T19:30",status:"CLOSED",pips:175,profit:175,rrr:2.9,emotion:"CONFIDENT",strategy:"Breakout Retest",notes:"Gold breakout above 2020. Waited for retest — textbook patience rewarded.",tags:"gold,breakout,patience" },
  { id:"t5",pair:"AUDUSD",dir:"SELL",lots:0.5,entry:0.66500,exit:0.66800,sl:0.66700,tp:0.65900,openTime:"2024-01-12T05:30",closeTime:"2024-01-12T09:00",status:"CLOSED",pips:-30,profit:-150,rrr:3.0,emotion:"GREEDY",strategy:"Price Action",notes:"Classic FOMO trade. Entered before setup confirmed. Lesson in patience.",tags:"fomo,lesson" },
  { id:"t6",pair:"GBPJPY",dir:"BUY",lots:0.2,entry:188.500,exit:189.200,sl:188.000,tp:189.500,openTime:"2024-01-15T09:00",closeTime:"2024-01-15T15:20",status:"CLOSED",pips:70,profit:140,rrr:1.4,emotion:"NEUTRAL",strategy:"Breakout Retest",notes:"Consolidation breakout on H1 with volume confirmation.",tags:"H1,breakout" },
  { id:"t7",pair:"EURUSD",dir:"SELL",lots:0.5,entry:1.09800,exit:1.09400,sl:1.10000,tp:1.09200,openTime:"2024-01-16T10:30",closeTime:"2024-01-16T17:00",status:"CLOSED",pips:40,profit:200,rrr:3.0,emotion:"DISCIPLINED",strategy:"Supply & Demand",notes:"Supply zone rejection. 1:3 setup. Held through pullbacks without moving SL early.",tags:"supply,discipline" },
  { id:"t8",pair:"XAUUSD",dir:"SELL",lots:0.1,entry:2040.00,exit:2025.50,sl:2048.00,tp:2015.00,openTime:"2024-01-18T08:00",closeTime:"2024-01-18T22:00",status:"CLOSED",pips:145,profit:145,rrr:3.1,emotion:"CONFIDENT",strategy:"Price Action",notes:"Gold rejection at all-time high. Perfect 3:1 setup. Patient entry.",tags:"gold,ath" },
  { id:"t9",pair:"USDCAD",dir:"BUY",lots:0.3,entry:1.34200,exit:null,sl:1.33900,tp:1.35000,openTime:"2024-01-22T14:00",closeTime:null,status:"OPEN",pips:null,profit:null,rrr:2.67,emotion:"NEUTRAL",strategy:"Trend Following",notes:"CAD weakness. Trend continuation setup.",tags:"trend,open" },
  { id:"t10",pair:"NZDUSD",dir:"BUY",lots:0.4,entry:0.61500,exit:null,sl:0.61200,tp:0.62200,openTime:"2024-01-23T07:00",closeTime:null,status:"OPEN",pips:null,profit:null,rrr:2.33,emotion:"CONFIDENT",strategy:"Price Action",notes:"Kiwi demand zone bounce. Strong daily structure.",tags:"demand,open" },
];

const EQ = [
  {d:"Jan 1",b:10000},{d:"Jan 8",b:10225},{d:"Jan 9",b:10315},
  {d:"Jan 10",b:10195},{d:"Jan 11",b:10370},{d:"Jan 12",b:10220},
  {d:"Jan 15",b:10360},{d:"Jan 16",b:10560},{d:"Jan 17",b:10695},{d:"Jan 18",b:10840},
];

/* ══════════════════════════════════
   GLOBAL STYLES
══════════════════════════════════ */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&family=Inter:wght@300;400;500;600;700&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg0:#060b14;--bg1:#0c1422;--bg2:#111e2e;--bg3:#172540;
  --sf:#182238;--sf2:#1e2d45;
  --bd:rgba(100,140,200,0.12);--bd2:rgba(100,140,200,0.25);
  --ac:#2563eb;--ac2:#06b6d4;--acd:rgba(37,99,235,0.15);
  --gn:#10b981;--gnd:rgba(16,185,129,0.12);
  --rd:#ef4444;--rdd:rgba(239,68,68,0.12);
  --gd:#f59e0b;--gdd:rgba(245,158,11,0.12);
  --pu:#8b5cf6;--pud:rgba(139,92,246,0.12);
  --t1:#e8f0ff;--t2:#8ba4cc;--t3:#3d5070;
  --mono:'IBM Plex Mono',monospace;--sans:'Inter',sans-serif;
  --r:8px;--r2:14px;
}
html,body,#root{height:100%;background:var(--bg0);color:var(--t1);font-family:var(--sans)}
.app{display:flex;height:100vh;overflow:hidden}

/* SIDEBAR */
.sb{width:194px;min-width:194px;flex-shrink:0;background:var(--bg1);border-right:1px solid var(--bd);display:flex;flex-direction:column;overflow-y:auto;overflow-x:hidden}
.sb-logo{padding:18px 15px 14px;border-bottom:1px solid var(--bd)}
.sb-brand{font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:3px;background:linear-gradient(120deg,var(--ac),var(--ac2));-webkit-background-clip:text;-webkit-text-fill-color:transparent}
.sb-sub{font-size:9px;color:var(--t3);letter-spacing:1.5px;margin-top:2px;text-transform:uppercase}
.sb-nav{flex:1;padding:10px 8px;display:flex;flex-direction:column;gap:1px}
.sb-sec{font-size:9px;color:var(--t3);letter-spacing:2px;font-weight:700;text-transform:uppercase;padding:10px 8px 4px}
.nb{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:6px;cursor:pointer;font-size:12px;font-weight:500;color:var(--t2);border:1px solid transparent;background:none;width:100%;text-align:left;font-family:var(--sans);transition:all .12s}
.nb:hover{background:var(--sf);color:var(--t1)}
.nb.on{background:var(--acd);color:var(--ac2);border-color:var(--ac)4d}
.sb-foot{padding:10px;border-top:1px solid var(--bd)}
.u-row{display:flex;align-items:center;gap:8px;padding:8px;border-radius:var(--r);background:var(--sf)}
.u-av{width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,var(--ac),var(--pu));display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff;flex-shrink:0}
.u-nm{font-size:11px;font-weight:600;line-height:1.2}
.u-pl{font-size:10px;font-family:var(--mono)}

/* TOPBAR */
.tb{height:50px;background:var(--bg1);border-bottom:1px solid var(--bd);display:flex;align-items:center;justify-content:space-between;padding:0 20px;flex-shrink:0}
.tb-title{font-size:14px;font-weight:600}
.tb-r{display:flex;align-items:center;gap:14px}
.ld{width:6px;height:6px;border-radius:50%;background:var(--gn);animation:blink 2s infinite}
@keyframes blink{0%,100%{opacity:1}50%{opacity:.3}}
.ll{display:flex;align-items:center;gap:5px;font-size:10px;color:var(--gn);font-family:var(--mono)}
.tb-dt{font-size:11px;color:var(--t3);font-family:var(--mono)}

/* MAIN */
.mc{flex:1;display:flex;flex-direction:column;overflow:hidden}
.pg{flex:1;overflow-y:auto;padding:18px 20px}

/* CARD */
.card{background:var(--sf);border:1px solid var(--bd);border-radius:var(--r2);padding:16px}
.ch{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
.ct{font-size:12px;font-weight:700;color:var(--t1)}
.cs{font-size:10px;color:var(--t3);margin-top:2px}

/* STATS — clickable */
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:16px}
.sc{position:relative;overflow:hidden;background:var(--sf);border:1px solid var(--bd);border-radius:var(--r2);padding:14px;cursor:pointer;transition:all .15s}
.sc:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,.3);border-color:var(--bd2)}
.sc::after{content:'';position:absolute;top:0;left:0;right:0;height:2px}
.sc.g::after{background:linear-gradient(90deg,var(--gn),transparent)}
.sc.b::after{background:linear-gradient(90deg,var(--ac),transparent)}
.sc.gold::after{background:linear-gradient(90deg,var(--gd),transparent)}
.sc.p::after{background:linear-gradient(90deg,var(--pu),transparent)}
.sc-click-hint{position:absolute;bottom:8px;right:10px;font-size:9px;color:var(--t3);opacity:0;transition:opacity .15s}
.sc:hover .sc-click-hint{opacity:1}
.si{position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:var(--r);display:flex;align-items:center;justify-content:center;font-size:14px}
.si.g{background:var(--gnd)}.si.b{background:var(--acd)}.si.gold{background:var(--gdd)}.si.p{background:var(--pud)}
.sl{font-size:9px;color:var(--t3);text-transform:uppercase;letter-spacing:1.2px;font-weight:700}
.sv{font-size:22px;font-weight:700;font-family:var(--mono);margin:5px 0 2px}
.sv.g{color:var(--gn)}.sv.b{color:var(--ac2)}.sv.gold{color:var(--gd)}.sv.p{color:var(--pu)}.sv.r{color:var(--rd)}
.sh{font-size:10px;color:var(--t2)}

/* STAT DRILL-DOWN MODAL */
.stat-modal-row{display:flex;align-items:center;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--bd);font-size:11px}
.stat-modal-row:last-child{border-bottom:none}
.stat-kpi-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px}
.stat-kpi{background:var(--bg2);border-radius:var(--r);padding:10px;text-align:center}
.stat-kpi .lbl{font-size:9px;color:var(--t3);text-transform:uppercase;letter-spacing:1px;margin-bottom:3px}
.stat-kpi .val{font-size:16px;font-weight:700;font-family:var(--mono)}

/* THEME PICKER */
.theme-btn{display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:var(--r);border:1px solid var(--bd);background:var(--sf);cursor:pointer;font-size:11px;font-weight:600;color:var(--t2);transition:all .12s;font-family:var(--sans)}
.theme-btn:hover{border-color:var(--bd2);color:var(--t1)}
.theme-panel{position:absolute;top:54px;right:14px;z-index:50;background:var(--bg1);border:1px solid var(--bd2);border-radius:var(--r2);padding:14px;box-shadow:0 12px 40px rgba(0,0,0,.5);width:240px;animation:fu .15s ease}
.theme-opt{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:var(--r);cursor:pointer;transition:background .1s;border:2px solid transparent;margin-bottom:4px}
.theme-opt:hover{background:var(--sf)}
.theme-opt.active{border-color:var(--ac);background:var(--acd)}
.theme-swatch{width:28px;height:28px;border-radius:6px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:14px}
.theme-name{font-size:12px;font-weight:600;color:var(--t1)}
.theme-sub{font-size:10px;color:var(--t3)}

/* GRIDS */
.g2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px}
.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.g5{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}
.gd{display:grid;grid-template-columns:1fr 290px;gap:12px;margin-bottom:16px}
.mb{margin-bottom:16px}
.f2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.f3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}

/* TABLE */
.tw{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:11px}
thead tr{background:rgba(100,140,200,.05)}
th{padding:8px 11px;text-align:left;font-size:9px;font-weight:700;color:var(--t3);text-transform:uppercase;letter-spacing:1.5px;white-space:nowrap;border-bottom:1px solid var(--bd)}
td{padding:10px 11px;border-bottom:1px solid var(--bd);white-space:nowrap}
tbody tr:hover td{background:var(--acd)}
tbody tr:last-child td{border-bottom:none}

/* BADGES */
.bx{display:inline-flex;align-items:center;padding:2px 7px;border-radius:4px;font-size:9px;font-weight:700;white-space:nowrap}
.bx.pair{background:var(--bg3);border:1px solid var(--bd);font-family:var(--mono);font-size:10px}
.bx.buy{background:var(--gnd);color:var(--gn)}
.bx.sell{background:var(--rdd);color:var(--rd)}
.bx.open{background:var(--acd);color:var(--ac2)}
.bx.closed{background:var(--bd);color:var(--t2)}

/* P/L */
.pos{color:var(--gn);font-family:var(--mono);font-weight:600}
.neg{color:var(--rd);font-family:var(--mono);font-weight:600}
.mono{font-family:var(--mono);font-size:11px}

/* FORM INPUTS */
.fg{display:flex;flex-direction:column;gap:4px;margin-bottom:10px}
label{font-size:9px;font-weight:700;color:var(--t3);text-transform:uppercase;letter-spacing:1.2px}
input,select,textarea{
  background:var(--bg2);border:1px solid var(--bd);border-radius:var(--r);
  padding:9px 11px;font-size:12px;color:var(--t1);font-family:var(--sans);
  outline:none;transition:border-color .15s;width:100%;
}
input:focus,select:focus,textarea:focus{border-color:var(--ac)}
input.err-field{border-color:var(--rd)!important}
select{cursor:pointer}
textarea{resize:vertical;min-height:90px;line-height:1.7}
input[type=range]{padding:0;cursor:pointer;accent-color:var(--ac);height:auto}
.err-msg{font-size:10px;color:var(--rd);margin-top:2px}

/* DIRECTION TOGGLE */
.dtog{display:flex;gap:8px}
.dtog button{flex:1;padding:9px;border-radius:var(--r);border:1px solid var(--bd);background:var(--bg2);font-size:13px;font-weight:700;cursor:pointer;color:var(--t3);transition:all .12s;font-family:var(--sans)}
.dtog button.bon{background:var(--gn);border-color:var(--gn);color:#fff}
.dtog button.son{background:var(--rd);border-color:var(--rd);color:#fff}

/* BUTTONS */
.btn{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:var(--r);font-size:12px;font-weight:600;cursor:pointer;border:none;transition:all .12s;font-family:var(--sans)}
.btn.pri{background:var(--ac);color:#fff}.btn.pri:hover{filter:brightness(1.15)}
.btn.sec{background:transparent;border:1px solid var(--bd);color:var(--t2)}.btn.sec:hover{border-color:var(--ac);color:var(--ac2)}
.btn.grn{background:var(--gn);color:#fff}.btn.grn:hover{filter:brightness(1.1)}
.btn.dng{background:var(--rdd);border:1px solid var(--rd)4d;color:var(--rd)}
.btn.sm{padding:4px 9px;font-size:10px}
.btn.fw{width:100%;justify-content:center;padding:11px;font-size:13px}
.btn.big{padding:13px 24px;font-size:14px}

/* TABS */
.tabs{display:flex;gap:2px;background:var(--bg2);border:1px solid var(--bd);border-radius:var(--r);padding:3px;margin-bottom:16px}
.tab{flex:1;padding:7px 8px;border-radius:6px;border:none;background:none;color:var(--t2);font-size:11px;font-weight:600;cursor:pointer;transition:all .12s;text-align:center;font-family:var(--sans)}
.tab.on{background:var(--sf2);color:var(--t1);box-shadow:0 1px 4px rgba(0,0,0,.3)}

/* MODAL */
.ov{position:fixed;inset:0;background:rgba(0,0,0,.75);z-index:100;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px);padding:16px}
.mdl{background:var(--bg1);border:1px solid var(--bd);border-radius:var(--r2);padding:22px;width:100%;max-width:640px;max-height:90vh;overflow-y:auto;box-shadow:0 24px 64px rgba(0,0,0,.6)}
.mh{display:flex;align-items:center;justify-content:space-between;margin-bottom:18px}
.mt{font-size:14px;font-weight:700}
.mf{display:flex;gap:8px;justify-content:flex-end;margin-top:18px;padding-top:14px;border-top:1px solid var(--bd)}

/* SUCCESS BANNER */
.success-banner{background:var(--gnd);border:1px solid var(--gn)66;border-radius:var(--r2);padding:16px 20px;margin-bottom:16px;display:flex;align-items:center;gap:12px;animation:pop .3s ease}
@keyframes pop{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:scale(1)}}
.sb-icon{font-size:24px;flex-shrink:0}
.sb-title{font-size:14px;font-weight:700;color:var(--gn);margin-bottom:2px}
.sb-sub{font-size:12px;color:var(--t2)}

/* PREVIEW */
.pi{display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--bd)}
.pi:last-child{border-bottom:none}
.pl_{font-size:11px;color:var(--t2)}
.pv{font-size:14px;font-weight:700;font-family:var(--mono)}

/* EMPTY */
.em{text-align:center;padding:36px 20px;color:var(--t3)}
.em-i{font-size:32px;margin-bottom:10px}

/* RISK */
.rr{margin-bottom:12px}
.ri{display:flex;justify-content:space-between;margin-bottom:4px;font-size:11px}
.bt{background:var(--bg2);border-radius:4px;height:5px;overflow:hidden}
.bf{height:100%;border-radius:4px;transition:width .5s}

/* ALERTS */
.al{display:flex;align-items:flex-start;gap:8px;padding:9px 12px;border-radius:var(--r);font-size:11px;font-weight:500;margin-bottom:7px;line-height:1.5}
.al.ok{background:var(--gnd);border:1px solid var(--gn)40;color:var(--gn)}
.al.warn{background:var(--gdd);border:1px solid var(--gd)40;color:var(--gd)}
.al.err{background:var(--rdd);border:1px solid var(--rd)40;color:var(--rd)}

/* JOURNAL */
.jc{background:var(--sf);border:1px solid var(--bd);border-radius:var(--r2);padding:14px;margin-bottom:10px;cursor:pointer;transition:border-color .12s}
.jc:hover{border-color:var(--bd2)}
.jc-t{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:8px}
.jc-p{font-family:var(--mono);font-size:12px;font-weight:700}
.jc-d{font-size:10px;color:var(--t3);margin-top:2px}
.jc-n{font-size:12px;color:var(--t2);line-height:1.65;margin-top:8px;padding-top:8px;border-top:1px solid var(--bd)}
.jc-g{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:8px}

/* PAIR BAR */
.pb{display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--bd)}
.pb:last-child{border-bottom:none}
.pbn{font-family:var(--mono);font-size:10px;font-weight:700;width:68px;flex-shrink:0}
.pbt{flex:1;height:6px;background:var(--bg2);border-radius:4px;overflow:hidden}
.pbb{height:100%;border-radius:4px}
.pbv{width:62px;text-align:right;font-family:var(--mono);font-size:10px;font-weight:700;flex-shrink:0}

/* CHART TOOLTIP */
.tt{background:var(--bg0)!important;border:1px solid var(--bd2)!important;border-radius:var(--r)!important;padding:9px 12px!important;font-family:var(--mono);font-size:10px}

/* CALC */
.cb{background:var(--bg2);border:1px solid var(--bd);border-radius:var(--r);padding:14px;margin-top:12px}
.cg{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ci .cl{font-size:9px;color:var(--t3);text-transform:uppercase;letter-spacing:1px;margin-bottom:4px}
.ci .cv{font-size:20px;font-weight:700;font-family:var(--mono)}

/* STRATEGY */
.stc{background:var(--sf);border:1px solid var(--bd);border-radius:var(--r2);padding:14px;transition:border-color .12s}
.stc:hover{border-color:var(--ac)}
.stc-s{background:var(--bg2);border-radius:var(--r);padding:8px;text-align:center}
.stc-s .l{font-size:9px;color:var(--t3);text-transform:uppercase;letter-spacing:1px;margin-bottom:2px}
.stc-s .v{font-size:13px;font-weight:700;font-family:var(--mono)}
.stc-r{font-size:11px;color:var(--t2);margin-bottom:4px;display:flex;gap:5px}

::-webkit-scrollbar{width:4px;height:4px}
::-webkit-scrollbar-track{background:var(--bg1)}
::-webkit-scrollbar-thumb{background:var(--bd2);border-radius:2px}
@keyframes fu{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
.fade{animation:fu .25s ease}

/* ── SIDEBAR ANIMATION ── */
.sb{transition:width .28s cubic-bezier(.4,0,.2,1),min-width .28s cubic-bezier(.4,0,.2,1)}
.sb.collapsed{width:54px;min-width:54px}
.sb.collapsed .sb-brand,
.sb.collapsed .sb-sub,
.sb.collapsed .sb-sec,
.sb.collapsed .nb-label,
.sb.collapsed .u-nm,
.sb.collapsed .u-pl,
.sb.collapsed .theme-strip-label,
.sb.collapsed .theme-dots{opacity:0;width:0;overflow:hidden;pointer-events:none;transition:opacity .15s}
.sb.collapsed .sb-logo{padding:14px 0;display:flex;justify-content:center;align-items:center}
.sb.collapsed .nb{justify-content:center;padding:9px 0}
.sb.collapsed .sb-nav{padding:10px 6px;gap:2px}
.sb.collapsed .sb-foot{padding:8px 6px}
.sb.collapsed .u-row{justify-content:center;padding:8px 6px;background:none}
.sb.collapsed .sb-logo-icon{display:flex}
.sb-logo-icon{display:none;font-size:18px}
.nb-label{transition:opacity .15s}
/* Toggle button */
.sb-toggle{width:28px;height:28px;border-radius:6px;border:1px solid var(--bd);background:var(--sf);cursor:pointer;display:flex;align-items:center;justify-content:center;color:var(--t2);transition:all .12s;flex-shrink:0}
.sb-toggle:hover{background:var(--sf2);color:var(--t1);border-color:var(--bd2)}
.toggle-icon{transition:transform .28s cubic-bezier(.4,0,.2,1);display:inline-block}
.collapsed .toggle-icon{transform:rotate(180deg)}
/* Tooltip for collapsed nav items */
.nb{position:relative}
.nb-tip{position:absolute;left:calc(100% + 10px);top:50%;transform:translateY(-50%);background:var(--bg0);border:1px solid var(--bd2);border-radius:6px;padding:5px 10px;font-size:11px;font-weight:600;color:var(--t1);white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .12s;z-index:200;box-shadow:0 4px 16px rgba(0,0,0,.4)}
.sb.collapsed .nb:hover .nb-tip{opacity:1}
`;

/* ══════════════════════════════════
   ICON
══════════════════════════════════ */
const SVG = {
  dashboard:"M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  trades:"M3 6h18M3 12h18M3 18h18",
  add:"M12 5v14M5 12h14",
  calc:"M6 2h12a2 2 0 012 2v16a2 2 0 01-2 2H6a2 2 0 01-2-2V4a2 2 0 012-2zm2 5h8M8 12h4M8 17h4m4-5v5",
  analytics:"M3 3v18h18M7 16l4-4 4 4 5-5",
  risk:"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  strategy:"M2 20h20M6 20V10l6-6 6 6v10M10 20v-5h4v5",
  journal:"M4 6h16M4 10h16M4 14h10m5 0l2 2-2 2",
  close:"M18 6L6 18M6 6l12 12",
  trash:"M3 6h18M5 6l1 14a2 2 0 002 2h8a2 2 0 002-2l1-14M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2",
  eye:"M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zm11 3a3 3 0 100-6 3 3 0 000 6z",
  check:"M20 6L9 17l-5-5",
  warn:"M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4m0 4h.01",
  info:"M12 8v4m0 4h.01M12 2a10 10 0 100 20A10 10 0 0012 2z",
  save:"M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2zM17 21v-8H7v8M7 3v5h8",
};
const Ic = ({ n, s = 14 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink:0 }}>
    {(SVG[n]||"").split("M").filter(Boolean).map((d,i)=><path key={i} d={`M${d}`}/>)}
  </svg>
);

/* ══════════════════════════════════
   MODAL + TOOLTIP
══════════════════════════════════ */
const Modal = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div className="ov" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="mdl fade">
        <div className="mh">
          <span className="mt">{title}</span>
          <button className="btn sec sm" onClick={onClose}><Ic n="close" s={12}/></button>
        </div>
        {children}
      </div>
    </div>
  );
};

const TT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="tt">
      <div style={{color:"var(--t2)",marginBottom:4}}>{label}</div>
      {payload.map((p,i)=>(
        <div key={i} style={{color:p.color||"#60a5fa",fontWeight:700}}>
          {p.name}: {typeof p.value==="number"&&Math.abs(p.value)>10?`$${p.value.toFixed(2)}`:p.value}
        </div>
      ))}
    </div>
  );
};

const fP  = v => v >= 0 ? `+$${v.toFixed(2)}` : `-$${Math.abs(v).toFixed(2)}`;
const fPip= v => v >= 0 ? `+${v.toFixed(1)}`  : `${v.toFixed(1)}`;

/* ══════════════════════════════════
   PAGE: DASHBOARD
══════════════════════════════════ */
const Dashboard = ({ trades, setPage }) => {
  const cl  = trades.filter(t=>t.status==="CLOSED");
  const op  = trades.filter(t=>t.status==="OPEN");
  const ws  = cl.filter(t=>t.profit>0);
  const ls  = cl.filter(t=>t.profit<=0);
  const tPL = cl.reduce((a,t)=>a+t.profit,0);
  const tPip= cl.reduce((a,t)=>a+(t.pips||0),0);
  const wr  = cl.length ? Math.round(ws.length/cl.length*100) : 0;
  const [modal,setModal]=useState(null); // "pl"|"wr"|"pips"|"open"

  const pairPL = PAIRS.map(p=>({
    p, pl: cl.filter(t=>t.pair===p).reduce((a,t)=>a+t.profit,0),
    n: cl.filter(t=>t.pair===p).length
  })).filter(d=>d.n>0).sort((a,b)=>b.pl-a.pl).slice(0,5);
  const mx = Math.max(...pairPL.map(d=>Math.abs(d.pl)),1);
  const pie = [{name:"Win",value:ws.length,color:"#10b981"},{name:"Loss",value:cl.length-ws.length,color:"#ef4444"}];

  // best & worst trade
  const best  = cl.length ? cl.reduce((a,t)=>t.profit>a.profit?t:a,cl[0]) : null;
  const worst = cl.length ? cl.reduce((a,t)=>t.profit<a.profit?t:a,cl[0]) : null;
  const avgPL = cl.length ? tPL/cl.length : 0;
  const avgPip= cl.length ? tPip/cl.length : 0;

  const TradeRow = ({t}) => (
    <div className="stat-modal-row">
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        <span className="bx pair">{t.pair}</span>
        <span className={`bx ${t.dir.toLowerCase()}`}>{t.dir}</span>
        <span style={{fontSize:10,color:"var(--t3)"}}>{new Date(t.openTime).toLocaleDateString()}</span>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:12}}>
        <span className="mono" style={{fontSize:10,color:"var(--t2)"}}>{t.lots} lots</span>
        {t.pips!=null && <span className={t.pips>=0?"pos":"neg"}>{fPip(t.pips)} pips</span>}
        <span className={t.profit!=null?(t.profit>=0?"pos":"neg"):"mono"} style={{minWidth:70,textAlign:"right"}}>
          {t.profit!=null?fP(t.profit):"Open"}
        </span>
      </div>
    </div>
  );

  return (
    <div className="fade">
      {/* CLICKABLE STAT CARDS */}
      <div className="stats">
        <div className="sc g" onClick={()=>setModal("pl")}>
          <div className="si g">📈</div>
          <div className="sl">Total P&L</div>
          <div className={`sv ${tPL>=0?"g":"r"}`}>{tPL>=0?"+$":"-$"}{Math.abs(tPL).toFixed(2)}</div>
          <div className="sh">{cl.length} closed trades</div>
          <div className="sc-click-hint">click to explore →</div>
        </div>
        <div className="sc b" onClick={()=>setModal("wr")}>
          <div className="si b">🎯</div>
          <div className="sl">Win Rate</div>
          <div className="sv b">{wr}%</div>
          <div className="sh">{ws.length}W / {cl.length-ws.length}L</div>
          <div className="sc-click-hint">click to explore →</div>
        </div>
        <div className="sc gold" onClick={()=>setModal("pips")}>
          <div className="si gold">⚡</div>
          <div className="sl">Total Pips</div>
          <div className={`sv ${tPip>=0?"gold":"r"}`}>{tPip>=0?"+":""}{tPip.toFixed(1)}</div>
          <div className="sh">Net pips earned</div>
          <div className="sc-click-hint">click to explore →</div>
        </div>
        <div className="sc p" onClick={()=>setModal("open")}>
          <div className="si p">🔓</div>
          <div className="sl">Open Trades</div>
          <div className="sv p">{op.length}</div>
          <div className="sh">Active positions</div>
          <div className="sc-click-hint">click to explore →</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="gd">
        <div className="card">
          <div className="ch"><div><div className="ct">Equity Curve</div><div className="cs">Balance history</div></div><span className="mono pos">$10,840</span></div>
          <ResponsiveContainer width="100%" height={185}>
            <AreaChart data={EQ}>
              <defs><linearGradient id="eq" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--ac)" stopOpacity={0.35}/>
                <stop offset="95%" stopColor="var(--ac)" stopOpacity={0}/>
              </linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,140,200,.1)"/>
              <XAxis dataKey="d" stroke="var(--t3)" tick={{fontSize:9,fill:"var(--t3)"}}/>
              <YAxis stroke="var(--t3)" tick={{fontSize:9,fill:"var(--t3)"}} domain={["auto","auto"]}/>
              <Tooltip content={<TT/>}/>
              <Area type="monotone" dataKey="b" name="Balance" stroke="var(--ac)" fill="url(#eq)" strokeWidth={2}/>
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <div className="ch"><div><div className="ct">Win/Loss</div><div className="cs">{cl.length} trades</div></div></div>
          <ResponsiveContainer width="100%" height={130}>
            <PieChart><Pie data={pie} cx="50%" cy="50%" innerRadius={36} outerRadius={58} paddingAngle={4} dataKey="value">
              {pie.map((e,i)=><Cell key={i} fill={e.color}/>)}
            </Pie><Tooltip content={<TT/>}/></PieChart>
          </ResponsiveContainer>
          <div style={{display:"flex",justifyContent:"center",gap:14,fontSize:11,marginTop:6}}>
            <span style={{color:"var(--gn)"}}>● {ws.length} Wins</span>
            <span style={{color:"var(--rd)"}}>● {cl.length-ws.length} Losses</span>
          </div>
        </div>
      </div>

      <div className="g2">
        <div className="card">
          <div className="ch"><div className="ct">P&L by Pair</div></div>
          {pairPL.length===0 ? <div className="em"><div className="em-i">📊</div><p>No data yet</p></div> :
            pairPL.map(d=>(
              <div className="pb" key={d.p}>
                <div className="pbn">{d.p}</div>
                <div className="pbt"><div className="pbb" style={{width:`${Math.abs(d.pl)/mx*100}%`,background:d.pl>=0?"var(--gn)":"var(--rd)"}}/></div>
                <div className={`pbv ${d.pl>=0?"pos":"neg"}`}>{d.pl>=0?"+$":"-$"}{Math.abs(d.pl)}</div>
              </div>
            ))
          }
        </div>
        <div className="card" style={{padding:0,overflow:"hidden"}}>
          <div style={{padding:"12px 14px",borderBottom:"1px solid var(--bd)"}}><div className="ct">Recent Trades</div></div>
          <div className="tw">
            <table>
              <thead><tr><th>Pair</th><th>Dir</th><th>Pips</th><th>P/L</th></tr></thead>
              <tbody>
                {[...trades].sort((a,b)=>new Date(b.openTime)-new Date(a.openTime)).slice(0,6).map(t=>(
                  <tr key={t.id}>
                    <td><span className="bx pair">{t.pair}</span></td>
                    <td><span className={`bx ${t.dir.toLowerCase()}`}>{t.dir}</span></td>
                    <td className={t.pips===null?"mono":t.pips>=0?"pos":"neg"}>{t.pips===null?"—":fPip(t.pips)}</td>
                    <td className={t.profit===null?"mono":t.profit>=0?"pos":"neg"}>{t.profit===null?"—":fP(t.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
        <button className="btn pri" onClick={()=>setPage("add")}><Ic n="add" s={14}/>Log New Trade</button>
        <button className="btn sec" onClick={()=>setPage("journal")}><Ic n="journal" s={14}/>Journal</button>
        <button className="btn sec" onClick={()=>setPage("analytics")}><Ic n="analytics" s={14}/>Analytics</button>
      </div>

      {/* ══ DRILL-DOWN: TOTAL P&L ══ */}
      <Modal open={modal==="pl"} onClose={()=>setModal(null)} title="📈 Total P&L Breakdown">
        <div className="stat-kpi-grid">
          <div className="stat-kpi"><div className="lbl">Total P&L</div><div className="val" style={{color:tPL>=0?"var(--gn)":"var(--rd)"}}>{fP(tPL)}</div></div>
          <div className="stat-kpi"><div className="lbl">Avg per Trade</div><div className="val" style={{color:avgPL>=0?"var(--gn)":"var(--rd)"}}>{fP(avgPL)}</div></div>
          <div className="stat-kpi"><div className="lbl">Closed Trades</div><div className="val" style={{color:"var(--ac2)"}}>{cl.length}</div></div>
          {best&&<div className="stat-kpi"><div className="lbl">Best Trade</div><div className="val" style={{color:"var(--gn)"}}>{fP(best.profit)}</div></div>}
          {worst&&<div className="stat-kpi"><div className="lbl">Worst Trade</div><div className="val" style={{color:"var(--rd)"}}>{fP(worst.profit)}</div></div>}
          <div className="stat-kpi"><div className="lbl">Profit Factor</div><div className="val" style={{color:"var(--gd)"}}>{ls.reduce((a,t)=>a+Math.abs(t.profit),0)>0?(ws.reduce((a,t)=>a+t.profit,0)/ls.reduce((a,t)=>a+Math.abs(t.profit),0)).toFixed(2):"∞"}</div></div>
        </div>
        <div style={{fontSize:11,fontWeight:700,color:"var(--t3)",textTransform:"uppercase",letterSpacing:1,marginBottom:8}}>All Closed Trades</div>
        <div style={{maxHeight:300,overflowY:"auto"}}>
          {[...cl].sort((a,b)=>b.profit-a.profit).map(t=><TradeRow key={t.id} t={t}/>)}
          {cl.length===0&&<div className="em" style={{padding:20}}><p>No closed trades yet</p></div>}
        </div>
        <div className="mf"><button className="btn pri" onClick={()=>{setModal(null);setPage("trades");}}>View Full Trade Log →</button></div>
      </Modal>

      {/* ══ DRILL-DOWN: WIN RATE ══ */}
      <Modal open={modal==="wr"} onClose={()=>setModal(null)} title="🎯 Win Rate Analysis">
        <div className="stat-kpi-grid">
          <div className="stat-kpi"><div className="lbl">Win Rate</div><div className="val" style={{color:"var(--ac2)"}}>{wr}%</div></div>
          <div className="stat-kpi"><div className="lbl">Wins</div><div className="val" style={{color:"var(--gn)"}}>{ws.length}</div></div>
          <div className="stat-kpi"><div className="lbl">Losses</div><div className="val" style={{color:"var(--rd)"}}>{cl.length-ws.length}</div></div>
          <div className="stat-kpi"><div className="lbl">Avg Win</div><div className="val" style={{color:"var(--gn)"}}>{ws.length?fP(ws.reduce((a,t)=>a+t.profit,0)/ws.length):"—"}</div></div>
          <div className="stat-kpi"><div className="lbl">Avg Loss</div><div className="val" style={{color:"var(--rd)"}}>{ls.length?fP(ls.reduce((a,t)=>a+t.profit,0)/ls.length):"—"}</div></div>
          <div className="stat-kpi"><div className="lbl">Avg RRR</div><div className="val" style={{color:"var(--gd)"}}>{cl.filter(t=>t.rrr>0).length?`1:${(cl.filter(t=>t.rrr>0).reduce((a,t)=>a+t.rrr,0)/cl.filter(t=>t.rrr>0).length).toFixed(2)}`:"—"}</div></div>
        </div>
        {/* Win rate bar */}
        <div style={{marginBottom:16}}>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:6}}>
            <span style={{color:"var(--gn)",fontWeight:700}}>{ws.length} Wins ({wr}%)</span>
            <span style={{color:"var(--rd)",fontWeight:700}}>{cl.length-ws.length} Losses ({100-wr}%)</span>
          </div>
          <div style={{height:10,background:"var(--bg2)",borderRadius:5,overflow:"hidden",display:"flex"}}>
            <div style={{width:`${wr}%`,background:"var(--gn)",transition:"width .5s"}}/>
            <div style={{flex:1,background:"var(--rd)"}}/>
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:"var(--gn)",marginBottom:8}}>✅ Winning Trades</div>
            <div style={{maxHeight:220,overflowY:"auto"}}>
              {ws.map(t=><TradeRow key={t.id} t={t}/>)}
              {ws.length===0&&<div style={{fontSize:11,color:"var(--t3)",padding:"10px 0"}}>No wins yet</div>}
            </div>
          </div>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:"var(--rd)",marginBottom:8}}>❌ Losing Trades</div>
            <div style={{maxHeight:220,overflowY:"auto"}}>
              {ls.map(t=><TradeRow key={t.id} t={t}/>)}
              {ls.length===0&&<div style={{fontSize:11,color:"var(--t3)",padding:"10px 0"}}>No losses yet</div>}
            </div>
          </div>
        </div>
      </Modal>

      {/* ══ DRILL-DOWN: TOTAL PIPS ══ */}
      <Modal open={modal==="pips"} onClose={()=>setModal(null)} title="⚡ Pip Performance">
        <div className="stat-kpi-grid">
          <div className="stat-kpi"><div className="lbl">Total Pips</div><div className="val" style={{color:tPip>=0?"var(--gd)":"var(--rd)"}}>{tPip>=0?"+":""}{tPip.toFixed(1)}</div></div>
          <div className="stat-kpi"><div className="lbl">Avg Pips/Trade</div><div className="val" style={{color:avgPip>=0?"var(--gd)":"var(--rd)"}}>{avgPip>=0?"+":""}{avgPip.toFixed(1)}</div></div>
          <div className="stat-kpi"><div className="lbl">Best Pips</div><div className="val" style={{color:"var(--gn)"}}>{cl.length?`+${Math.max(...cl.map(t=>t.pips||0)).toFixed(1)}`:"—"}</div></div>
          <div className="stat-kpi"><div className="lbl">Worst Pips</div><div className="val" style={{color:"var(--rd)"}}>{cl.length?`${Math.min(...cl.map(t=>t.pips||0)).toFixed(1)}`:"—"}</div></div>
          <div className="stat-kpi"><div className="lbl">Win Pips</div><div className="val" style={{color:"var(--gn)"}}>{ws.length?`+${ws.reduce((a,t)=>a+(t.pips||0),0).toFixed(1)}`:"—"}</div></div>
          <div className="stat-kpi"><div className="lbl">Loss Pips</div><div className="val" style={{color:"var(--rd)"}}>{ls.length?`${ls.reduce((a,t)=>a+(t.pips||0),0).toFixed(1)}`:"—"}</div></div>
        </div>
        <div style={{fontSize:11,fontWeight:700,color:"var(--t3)",textTransform:"uppercase",letterSpacing:1,marginBottom:8}}>Trades by Pips (best → worst)</div>
        <div style={{maxHeight:300,overflowY:"auto"}}>
          {[...cl].sort((a,b)=>(b.pips||0)-(a.pips||0)).map(t=><TradeRow key={t.id} t={t}/>)}
          {cl.length===0&&<div className="em" style={{padding:20}}><p>No closed trades yet</p></div>}
        </div>
      </Modal>

      {/* ══ DRILL-DOWN: OPEN TRADES ══ */}
      <Modal open={modal==="open"} onClose={()=>setModal(null)} title="🔓 Active Open Trades">
        {op.length===0?(
          <div className="em">
            <div className="em-i">🔓</div>
            <p style={{marginBottom:12}}>No open trades at the moment.</p>
            <button className="btn pri" onClick={()=>{setModal(null);setPage("add");}}>Log a Trade →</button>
          </div>
        ):(
          <>
            <div className="stat-kpi-grid" style={{marginBottom:16}}>
              <div className="stat-kpi"><div className="lbl">Open Positions</div><div className="val" style={{color:"var(--pu)"}}>{op.length}</div></div>
              <div className="stat-kpi"><div className="lbl">Total Lots</div><div className="val" style={{color:"var(--ac2)"}}>{op.reduce((a,t)=>a+t.lots,0).toFixed(2)}</div></div>
              <div className="stat-kpi"><div className="lbl">Pairs Active</div><div className="val" style={{color:"var(--gd)"}}>{[...new Set(op.map(t=>t.pair))].length}</div></div>
            </div>
            {op.map(t=>(
              <div key={t.id} style={{background:"var(--bg2)",border:"1px solid var(--bd)",borderRadius:"var(--r)",padding:"12px 14px",marginBottom:8}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <span className="bx pair">{t.pair}</span>
                    <span className={`bx ${t.dir.toLowerCase()}`}>{t.dir}</span>
                    <span className="bx open">OPEN</span>
                  </div>
                  <span style={{fontFamily:"var(--mono)",fontSize:11,color:"var(--t2)"}}>{t.lots} lots</span>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,fontSize:10}}>
                  <div><span style={{color:"var(--t3)"}}>Entry: </span><span style={{fontFamily:"var(--mono)",color:"var(--t1)"}}>{t.entry}</span></div>
                  <div><span style={{color:"var(--rd)"}}>SL: </span><span style={{fontFamily:"var(--mono)",color:"var(--rd)"}}>{t.sl??'—'}</span></div>
                  <div><span style={{color:"var(--gn)"}}>TP: </span><span style={{fontFamily:"var(--mono)",color:"var(--gn)"}}>{t.tp??'—'}</span></div>
                  <div><span style={{color:"var(--t3)"}}>RRR: </span><span style={{fontFamily:"var(--mono)",color:"var(--gd)"}}>{t.rrr?`1:${t.rrr}`:"—"}</span></div>
                  <div><span style={{color:"var(--t3)"}}>Since: </span><span style={{fontFamily:"var(--mono)",color:"var(--t2)"}}>{new Date(t.openTime).toLocaleDateString()}</span></div>
                  <div><span className="bx" style={{background:`${EC[t.emotion]}18`,color:EC[t.emotion]}}>{t.emotion}</span></div>
                </div>
                {t.notes&&<div style={{marginTop:8,fontSize:11,color:"var(--t2)",borderTop:"1px solid var(--bd)",paddingTop:8,lineHeight:1.5}}>{t.notes.slice(0,120)}{t.notes.length>120?"…":""}</div>}
              </div>
            ))}
            <div className="mf">
              <button className="btn pri" onClick={()=>{setModal(null);setPage("trades");}}>Manage in Trade Log →</button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   PAGE: ADD TRADE  — completely rewritten with onClick logic
   NO form submit, NO required attr, NO global toast dependency
   All validation is manual with visible inline messages
══════════════════════════════════════════════════════════════ */
const BLANK = () => ({
  pair:"EURUSD", dir:"BUY", lots:"0.10",
  entry:"", sl:"", tp:"", exit:"", closeTime:"",
  openTime: new Date().toISOString().slice(0,16),
  strategy:"Price Action", emotion:"NEUTRAL",
  notes:"", tags:"",
});

const AddTrade = ({ onAdd, setPage }) => {
  const [f,    setF]   = useState(BLANK());
  const [errMsg,setErrMsg] = useState(""); // single error string shown in red banner
  const [pv,   setPv]  = useState(null);
  const [done, setDone]= useState(null);

  // ── update field, clear error ──
  const up = (k, v) => { setF(x=>({...x,[k]:v})); setErrMsg(""); };

  // ── Live preview ──
  useEffect(()=>{
    const en=parseFloat(f.entry), sl=parseFloat(f.sl), tp=parseFloat(f.tp), lots=parseFloat(f.lots);
    if(!isNaN(en)&&!isNaN(sl)&&!isNaN(tp)&&!isNaN(lots)&&lots>0&&en>0&&sl>0&&tp>0){
      const slPips=Math.abs(Pip.count(f.pair,f.dir,en,sl));
      const tpPips=Math.abs(Pip.count(f.pair,f.dir,en,tp));
      const ratio =Pip.rrr(f.pair,f.dir,en,sl,tp);
      const ex    =parseFloat(f.exit);
      const pl    =(!isNaN(ex)&&ex>0) ? Pip.pl(f.pair,f.dir,en,ex,lots)    : null;
      const pips  =(!isNaN(ex)&&ex>0) ? Pip.count(f.pair,f.dir,en,ex) : null;
      setPv({slPips,tpPips,ratio,pl,pips,ps:Pip.size(f.pair)});
    } else { setPv(null); }
  },[f.entry,f.sl,f.tp,f.lots,f.exit,f.pair,f.dir]);

  // ── MAIN SUBMIT via onClick (no form, no HTML5 validation) ──
  const handleLog = () => {
    setErrMsg("");

    // parse values from plain text/number strings
    const en   = parseFloat(f.entry);
    const lots = parseFloat(f.lots);

    // validate only the two required fields
    if (!f.entry || isNaN(en) || en <= 0) {
      setErrMsg("⚠️  Entry Price is required — please type a price like 1.10000");
      return;
    }
    if (!f.lots || isNaN(lots) || lots <= 0) {
      setErrMsg("⚠️  Lot Size is required — please type a value like 0.10");
      return;
    }

    const ex  = parseFloat(f.exit);
    const sl  = parseFloat(f.sl);
    const tp  = parseFloat(f.tp);
    const isClosed = (f.exit !== "" && !isNaN(ex) && ex > 0);

    const trade = {
      id:        "t" + Date.now(),
      pair:      f.pair,
      dir:       f.dir,
      lots:      lots,
      entry:     en,
      exit:      isClosed ? ex : null,
      sl:        (!isNaN(sl) && f.sl !== "") ? sl : null,
      tp:        (!isNaN(tp) && f.tp !== "") ? tp : null,
      openTime:  f.openTime,
      closeTime: isClosed ? (f.closeTime || f.openTime) : null,
      status:    isClosed ? "CLOSED" : "OPEN",
      pips:      isClosed ? Pip.count(f.pair,f.dir,en,ex) : null,
      profit:    isClosed ? Pip.pl(f.pair,f.dir,en,ex,lots) : null,
      rrr:       (!isNaN(sl)&&!isNaN(tp)&&f.sl&&f.tp) ? Pip.rrr(f.pair,f.dir,en,sl,tp) : 0,
      emotion:   f.emotion,
      strategy:  f.strategy,
      notes:     f.notes,
      tags:      f.tags,
    };

    onAdd(trade);
    setDone(trade);
    setF(BLANK());
    setPv(null);
  };

  return (
    <div className="fade">

      {/* ── SUCCESS BANNER ── */}
      {done && (
        <div className="success-banner">
          <div className="sb-icon">{done.status==="CLOSED"?(done.profit>=0?"🟢":"🔴"):"🟡"}</div>
          <div style={{flex:1}}>
            <div className="sb-title">✅ Trade Logged: {done.pair} {done.dir} · {done.lots} lots</div>
            <div className="sb-sub">
              {done.status==="CLOSED"
                ? `${done.profit>=0?"Win":"Loss"}: ${fP(done.profit)}  (${fPip(done.pips)} pips)`
                : "Open trade saved — monitoring active"}
              {"  "}
              <span style={{cursor:"pointer",textDecoration:"underline",color:"var(--gn)"}} onClick={()=>setPage("trades")}>
                View in Trade Log →
              </span>
            </div>
          </div>
          <button className="btn sec sm" style={{marginLeft:8,flexShrink:0}} onClick={()=>setDone(null)}>✕</button>
        </div>
      )}

      {/* ── ERROR BANNER ── */}
      {errMsg && (
        <div style={{background:"var(--rdd)",border:"1px solid rgba(239,68,68,.4)",borderRadius:"var(--r)",padding:"12px 16px",marginBottom:14,fontSize:13,fontWeight:600,color:"#fca5a5",display:"flex",alignItems:"center",gap:10}}>
          {errMsg}
          <button className="btn sec sm" style={{marginLeft:"auto"}} onClick={()=>setErrMsg("")}>✕</button>
        </div>
      )}

      <div style={{display:"grid",gridTemplateColumns:"1fr 272px",gap:16,alignItems:"start"}}>

        {/* ── FORM CARD ── */}
        <div className="card">
          <div className="ch">
            <div className="ct">📋 Trade Entry</div>
            <span style={{fontSize:10,color:"var(--t3)"}}>Only Entry & Lots are required</span>
          </div>

          {/* Pair + Direction */}
          <div className="f2">
            <div className="fg">
              <label>Currency Pair</label>
              <select value={f.pair} onChange={e=>up("pair",e.target.value)}>
                {PAIRS.map(p=><option key={p}>{p}</option>)}
              </select>
            </div>
            <div className="fg">
              <label>Direction</label>
              <div className="dtog">
                <button type="button" className={f.dir==="BUY"?"bon":""} onClick={()=>up("dir","BUY")}>▲ BUY</button>
                <button type="button" className={f.dir==="SELL"?"son":""} onClick={()=>up("dir","SELL")}>▼ SELL</button>
              </div>
            </div>
          </div>

          {/* Lot + Entry — TYPE=TEXT to avoid browser number-input quirks */}
          <div className="f2">
            <div className="fg">
              <label>Lot Size ★ required</label>
              <input
                type="text"
                inputMode="decimal"
                value={f.lots}
                onChange={e=>up("lots",e.target.value)}
                placeholder="e.g. 0.10"
                style={{borderColor: errMsg&&(!f.lots||isNaN(parseFloat(f.lots)))?"var(--rd)":""}}
              />
            </div>
            <div className="fg">
              <label>Entry Price ★ required</label>
              <input
                type="text"
                inputMode="decimal"
                value={f.entry}
                onChange={e=>up("entry",e.target.value)}
                placeholder={f.pair==="XAUUSD"?"2020.00":f.pair.endsWith("JPY")?"148.500":"1.10000"}
                style={{borderColor: errMsg&&(!f.entry||isNaN(parseFloat(f.entry)))?"var(--rd)":""}}
              />
            </div>
          </div>

          {/* SL + TP */}
          <div className="f2">
            <div className="fg">
              <label>Stop Loss <span style={{color:"var(--t3)"}}>optional</span></label>
              <input type="text" inputMode="decimal" value={f.sl} onChange={e=>up("sl",e.target.value)}
                placeholder="e.g. 1.09800" style={{borderColor:f.sl?"rgba(239,68,68,.5)":""}}/>
            </div>
            <div className="fg">
              <label>Take Profit <span style={{color:"var(--t3)"}}>optional</span></label>
              <input type="text" inputMode="decimal" value={f.tp} onChange={e=>up("tp",e.target.value)}
                placeholder="e.g. 1.10500" style={{borderColor:f.tp?"rgba(16,185,129,.5)":""}}/>
            </div>
          </div>

          {/* Exit + Open Time */}
          <div className="f2">
            <div className="fg">
              <label>Exit Price <span style={{fontSize:9,color:"var(--ac)"}}>empty = open trade</span></label>
              <input type="text" inputMode="decimal" value={f.exit} onChange={e=>up("exit",e.target.value)}
                placeholder="Leave blank to keep open"/>
            </div>
            <div className="fg">
              <label>Open Date & Time</label>
              <input type="datetime-local" value={f.openTime} onChange={e=>up("openTime",e.target.value)}/>
            </div>
          </div>

          {/* Close Time only shown when exit is filled */}
          {f.exit.trim() !== "" && (
            <div className="fg">
              <label>Close Date & Time <span style={{color:"var(--t3)"}}>optional</span></label>
              <input type="datetime-local" value={f.closeTime} onChange={e=>up("closeTime",e.target.value)}/>
            </div>
          )}

          {/* Strategy + Emotion */}
          <div className="f2">
            <div className="fg">
              <label>Strategy</label>
              <select value={f.strategy} onChange={e=>up("strategy",e.target.value)}>
                {STRATS.map(s=><option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="fg">
              <label>Emotional State</label>
              <select value={f.emotion} onChange={e=>up("emotion",e.target.value)} style={{color:EC[f.emotion]}}>
                {EMOTIONS.map(em=><option key={em} value={em} style={{color:EC[em]}}>{em}</option>)}
              </select>
            </div>
          </div>

          {/* Journal Notes */}
          <div className="fg">
            <label>📓 Journal Notes <span style={{color:"var(--t3)",fontSize:9}}>setup · emotions · lessons</span></label>
            <textarea value={f.notes} onChange={e=>up("notes",e.target.value)}
              placeholder={"What made you take this trade?\n• Confluences you saw\n• How you felt\n• Result & lessons learned"}/>
          </div>

          {/* Tags */}
          <div className="fg" style={{marginBottom:18}}>
            <label>Tags <span style={{color:"var(--t3)",fontSize:9}}>comma-separated</span></label>
            <input type="text" value={f.tags} onChange={e=>up("tags",e.target.value)} placeholder="H4, breakout, london, patience"/>
          </div>

          {/* ★ THE LOG BUTTON — plain onClick, no form submit ★ */}
          <button
            type="button"
            className="btn grn fw"
            style={{fontSize:14,padding:"13px",letterSpacing:".3px"}}
            onClick={handleLog}
          >
            💾 &nbsp;Log Trade
          </button>

          <div style={{textAlign:"center",marginTop:9,fontSize:10,color:"var(--t3)"}}>
            No Exit Price = Open trade &nbsp;·&nbsp; With Exit Price = Closed trade
          </div>
        </div>

        {/* ── LIVE PREVIEW PANEL ── */}
        <div>
          <div className="card mb">
            <div className="ch"><div className="ct">⚡ Live Preview</div></div>
            {pv ? (
              <>
                {[
                  ["Pip Size",   String(pv.ps),          "var(--t2)"],
                  ["SL Distance",`${pv.slPips} pips`,    "var(--rd)"],
                  ["TP Distance",`${pv.tpPips} pips`,    "var(--gn)"],
                  ["Risk/Reward",`1 : ${pv.ratio}`,      pv.ratio>=2?"var(--gn)":"var(--gd)"],
                ].map(([lbl,val,c])=>(
                  <div className="pi" key={lbl}>
                    <span className="pl_">{lbl}</span>
                    <span className="pv" style={{color:c}}>{val}</span>
                  </div>
                ))}
                {pv.pips!==null&&(
                  <div className="pi">
                    <span className="pl_">Pips @ Exit</span>
                    <span className={`pv ${pv.pips>=0?"pos":"neg"}`}>{fPip(pv.pips)}</span>
                  </div>
                )}
                {pv.pl!==null&&(
                  <div style={{background:pv.pl>=0?"var(--gnd)":"var(--rdd)",border:`1px solid ${pv.pl>=0?"rgba(16,185,129,.35)":"rgba(239,68,68,.35)"}`,borderRadius:"var(--r)",padding:12,textAlign:"center",marginTop:10}}>
                    <div style={{fontSize:10,color:"var(--t2)",marginBottom:4}}>Projected P/L</div>
                    <div style={{fontSize:22,fontWeight:700,fontFamily:"var(--mono)",color:pv.pl>=0?"var(--gn)":"var(--rd)"}}>{fP(pv.pl)}</div>
                  </div>
                )}
                <div style={{marginTop:10,padding:9,borderRadius:"var(--r)",background:pv.ratio>=2?"var(--gnd)":"var(--gdd)",fontSize:11,fontWeight:600,textAlign:"center",color:pv.ratio>=2?"var(--gn)":"var(--gd)"}}>
                  {pv.ratio>=3?"🔥 Excellent RRR":pv.ratio>=2?"✅ Good RRR":"⚠️ Low RRR — reconsider"}
                </div>
              </>
            ):(
              <div className="em" style={{padding:"18px 10px"}}>
                <p style={{fontSize:11,lineHeight:1.7}}>Enter Entry, SL & TP prices to see live pip calculations</p>
              </div>
            )}
          </div>

          <div className="card">
            <div className="ch"><div className="ct">📐 Pip Size Rules</div></div>
            {[
              ["Standard pairs",  "0.0001 = 1 pip", "EURUSD, GBPUSD..."],
              ["JPY pairs",       "0.01 = 1 pip",   "USDJPY, GBPJPY..."],
              ["Gold (XAUUSD)",   "0.01 = 1 pip",   "$10 per pip/lot"],
            ].map(([l,r,eg])=>(
              <div key={l} style={{paddingBottom:9,marginBottom:9,borderBottom:"1px solid var(--bd)"}}>
                <div style={{fontSize:11,fontWeight:600,marginBottom:1}}>{l}</div>
                <div style={{fontSize:11,fontFamily:"var(--mono)",color:"var(--ac2)"}}>{r}</div>
                <div style={{fontSize:10,color:"var(--t3)",marginTop:1}}>{eg}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ══════════════════════════════════
   PAGE: TRADE LOG  (with Edit + custom Delete confirm)
══════════════════════════════════ */
const TradeLog = ({ trades, onDelete, onEdit }) => {
  const [fp,setFp]=useState(""); const [fd,setFd]=useState(""); const [fs,setFs]=useState("");
  const [det,setDet]   = useState(null);  // view detail modal
  const [delId,setDelId]= useState(null); // delete confirm modal
  const [editT,setEditT]= useState(null); // trade being edited
  const [ef,setEf]     = useState(null);  // edit form fields
  const [editOk,setEditOk]=useState(false);

  const list = trades
    .filter(t=>(!fp||t.pair===fp)&&(!fd||t.dir===fd)&&(!fs||t.status===fs))
    .sort((a,b)=>new Date(b.openTime)-new Date(a.openTime));

  // Open edit modal — pre-fill form from trade
  const openEdit = (t) => {
    setEditT(t);
    setEf({
      pair:     t.pair,
      dir:      t.dir,
      lots:     String(t.lots),
      entry:    String(t.entry),
      sl:       t.sl   != null ? String(t.sl)  : "",
      tp:       t.tp   != null ? String(t.tp)  : "",
      exit:     t.exit != null ? String(t.exit): "",
      openTime: t.openTime  || "",
      closeTime:t.closeTime || "",
      strategy: t.strategy  || "Price Action",
      emotion:  t.emotion   || "NEUTRAL",
      notes:    t.notes     || "",
      tags:     t.tags      || "",
    });
    setEditOk(false);
  };

  const saveEdit = () => {
    if (!ef || !editT) return;
    const en   = parseFloat(ef.entry);
    const lots = parseFloat(ef.lots);
    if (isNaN(en)||en<=0 || isNaN(lots)||lots<=0) return;

    const ex   = parseFloat(ef.exit);
    const sl   = parseFloat(ef.sl);
    const tp   = parseFloat(ef.tp);
    const isClosed = ef.exit.trim()!==""&&!isNaN(ex)&&ex>0;

    const updated = {
      ...editT,
      pair:     ef.pair,
      dir:      ef.dir,
      lots:     lots,
      entry:    en,
      exit:     isClosed ? ex : null,
      sl:       ef.sl.trim()&&!isNaN(sl) ? sl : null,
      tp:       ef.tp.trim()&&!isNaN(tp) ? tp : null,
      openTime: ef.openTime,
      closeTime:isClosed?(ef.closeTime||ef.openTime):null,
      status:   isClosed?"CLOSED":"OPEN",
      pips:     isClosed ? Pip.count(ef.pair,ef.dir,en,ex) : null,
      profit:   isClosed ? Pip.pl(ef.pair,ef.dir,en,ex,lots) : null,
      rrr:      (ef.sl.trim()&&ef.tp.trim()&&!isNaN(sl)&&!isNaN(tp))
                  ? Pip.rrr(ef.pair,ef.dir,en,sl,tp) : 0,
      emotion:  ef.emotion,
      strategy: ef.strategy,
      notes:    ef.notes,
      tags:     ef.tags,
    };
    onEdit(updated);
    setEditOk(true);
    setTimeout(()=>{ setEditT(null); setEf(null); setEditOk(false); }, 1200);
  };

  const confirmDelete = () => {
    if (delId) { onDelete(delId); setDelId(null); }
  };

  const ue = (k,v) => setEf(x=>({...x,[k]:v}));

  return (
    <div className="fade">
      {/* Filters */}
      <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap",alignItems:"center"}}>
        <select value={fp} onChange={e=>setFp(e.target.value)} style={{width:120}}>
          <option value="">All Pairs</option>{PAIRS.map(p=><option key={p}>{p}</option>)}
        </select>
        <select value={fd} onChange={e=>setFd(e.target.value)} style={{width:110}}>
          <option value="">All Dir</option><option>BUY</option><option>SELL</option>
        </select>
        <select value={fs} onChange={e=>setFs(e.target.value)} style={{width:115}}>
          <option value="">All Status</option><option>OPEN</option><option>CLOSED</option>
        </select>
        <span style={{fontSize:10,color:"var(--t3)",marginLeft:4}}>{list.length} results</span>
      </div>

      {/* Table */}
      <div className="card" style={{padding:0}}>
        <div className="tw">
          <table>
            <thead><tr>
              <th>Date</th><th>Pair</th><th>Dir</th><th>Lots</th>
              <th>Entry</th><th>Exit</th><th>SL</th><th>TP</th>
              <th>Pips</th><th>P/L</th><th>RRR</th>
              <th>Strategy</th><th>Emotion</th><th>Status</th><th>Actions</th>
            </tr></thead>
            <tbody>
              {list.map(t=>(
                <tr key={t.id}>
                  <td className="mono">{new Date(t.openTime).toLocaleDateString()}</td>
                  <td><span className="bx pair">{t.pair}</span></td>
                  <td><span className={`bx ${t.dir.toLowerCase()}`}>{t.dir}</span></td>
                  <td className="mono">{t.lots}</td>
                  <td className="mono">{t.entry}</td>
                  <td className="mono">{t.exit??'—'}</td>
                  <td className="mono" style={{color:"var(--rd)"}}>{t.sl??'—'}</td>
                  <td className="mono" style={{color:"var(--gn)"}}>{t.tp??'—'}</td>
                  <td className={t.pips===null?"mono":t.pips>=0?"pos":"neg"}>{t.pips===null?"—":fPip(t.pips)}</td>
                  <td className={t.profit===null?"mono":t.profit>=0?"pos":"neg"}>{t.profit===null?"—":fP(t.profit)}</td>
                  <td className="mono">{t.rrr?`1:${t.rrr}`:"—"}</td>
                  <td style={{fontSize:10,maxWidth:95,overflow:"hidden",textOverflow:"ellipsis"}}>{t.strategy||"—"}</td>
                  <td><span className="bx" style={{background:`${EC[t.emotion]}18`,color:EC[t.emotion]}}>{t.emotion}</span></td>
                  <td><span className={`bx ${t.status.toLowerCase()}`}>{t.status}</span></td>
                  <td>
                    <div style={{display:"flex",gap:4}}>
                      {/* VIEW */}
                      <button className="btn sec sm" title="View" onClick={()=>setDet(t)}><Ic n="eye" s={11}/></button>
                      {/* EDIT */}
                      <button className="btn sec sm" title="Edit"
                        style={{color:"#f59e0b",borderColor:"rgba(245,158,11,.35)"}}
                        onClick={()=>openEdit(t)}>
                        ✏️
                      </button>
                      {/* DELETE — opens custom confirm, no window.confirm */}
                      <button className="btn dng sm" title="Delete" onClick={()=>setDelId(t.id)}>
                        <Ic n="trash" s={11}/>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {list.length===0&&<div className="em"><div className="em-i">📋</div><p>No trades match filters</p></div>}
        </div>
      </div>

      {/* ── DELETE CONFIRM MODAL ── */}
      <Modal open={!!delId} onClose={()=>setDelId(null)} title="🗑️ Delete Trade?">
        <div style={{textAlign:"center",padding:"10px 0 20px"}}>
          <div style={{fontSize:40,marginBottom:12}}>⚠️</div>
          <div style={{fontSize:14,fontWeight:600,marginBottom:8}}>Are you sure?</div>
          <div style={{fontSize:12,color:"var(--t2)",marginBottom:24}}>This trade will be permanently removed from your log and journal.</div>
          <div style={{display:"flex",gap:10,justifyContent:"center"}}>
            <button className="btn sec" style={{minWidth:100}} onClick={()=>setDelId(null)}>Cancel</button>
            <button className="btn dng" style={{minWidth:120,background:"var(--rd)",color:"#fff",border:"none"}} onClick={confirmDelete}>
              <Ic n="trash" s={13}/> Yes, Delete
            </button>
          </div>
        </div>
      </Modal>

      {/* ── VIEW DETAIL MODAL ── */}
      <Modal open={!!det} onClose={()=>setDet(null)} title={det?`${det.pair} ${det.dir} — Detail`:""}>
        {det&&(
          <div>
            <div className="f2" style={{marginBottom:12}}>
              {[["Pair",det.pair],["Direction",det.dir],["Lots",det.lots],["Entry",det.entry],["Exit",det.exit??"Open"],["SL",det.sl??"—"],["TP",det.tp??"—"],["Pips",det.pips!==null?fPip(det.pips):"—"],["P/L",det.profit!==null?fP(det.profit):"—"],["RRR",det.rrr?`1:${det.rrr}`:"—"],["Strategy",det.strategy||"—"],["Status",det.status]].map(([l,v])=>(
                <div key={l} className="fg"><label>{l}</label><div style={{fontFamily:"var(--mono)",fontSize:12,color:"var(--t1)",paddingTop:4}}>{v}</div></div>
              ))}
            </div>
            <div className="fg" style={{marginBottom:10}}>
              <label>Emotion</label>
              <span className="bx" style={{background:`${EC[det.emotion]}20`,color:EC[det.emotion],padding:"4px 10px",fontSize:11,width:"fit-content",marginTop:4,borderRadius:"var(--r)"}}>{det.emotion}</span>
            </div>
            {det.notes&&(
              <div className="fg">
                <label>Journal Notes</label>
                <div style={{background:"var(--bg2)",border:"1px solid var(--bd)",borderRadius:"var(--r)",padding:12,fontSize:12,color:"var(--t2)",lineHeight:1.75,marginTop:4,whiteSpace:"pre-wrap"}}>{det.notes}</div>
              </div>
            )}
            {det.tags&&<div style={{marginTop:10,display:"flex",gap:5,flexWrap:"wrap"}}>{det.tags.split(",").map(t=>t.trim()).filter(Boolean).map(t=><span key={t} className="bx" style={{background:"var(--bg3)",color:"var(--t2)"}}>{t}</span>)}</div>}
            <div className="mf">
              <button className="btn sec" onClick={()=>setDet(null)}>Close</button>
              <button className="btn sec" style={{color:"#f59e0b",borderColor:"rgba(245,158,11,.35)"}} onClick={()=>{setDet(null);openEdit(det);}}>✏️ Edit Trade</button>
            </div>
          </div>
        )}
      </Modal>

      {/* ── EDIT MODAL ── */}
      <Modal open={!!editT} onClose={()=>setEditT(null)} title={editT?`✏️ Edit Trade — ${editT.pair} ${editT.dir}`:""}>
        {ef&&(
          <div>
            {editOk&&(
              <div style={{background:"var(--gnd)",border:"1px solid rgba(16,185,129,.4)",borderRadius:"var(--r)",padding:"10px 14px",marginBottom:14,fontSize:12,fontWeight:600,color:"var(--gn)",display:"flex",alignItems:"center",gap:8}}>
                ✅ Trade updated successfully!
              </div>
            )}
            {/* Pair + Direction */}
            <div className="f2">
              <div className="fg">
                <label>Currency Pair</label>
                <select value={ef.pair} onChange={e=>ue("pair",e.target.value)}>
                  {PAIRS.map(p=><option key={p}>{p}</option>)}
                </select>
              </div>
              <div className="fg">
                <label>Direction</label>
                <div className="dtog">
                  <button type="button" className={ef.dir==="BUY"?"bon":""} onClick={()=>ue("dir","BUY")}>▲ BUY</button>
                  <button type="button" className={ef.dir==="SELL"?"son":""} onClick={()=>ue("dir","SELL")}>▼ SELL</button>
                </div>
              </div>
            </div>
            {/* Lot + Entry */}
            <div className="f2">
              <div className="fg"><label>Lot Size</label><input type="number" step="0.01" value={ef.lots} onChange={e=>ue("lots",e.target.value)}/></div>
              <div className="fg"><label>Entry Price</label><input type="number" step="any" value={ef.entry} onChange={e=>ue("entry",e.target.value)}/></div>
            </div>
            {/* SL + TP */}
            <div className="f2">
              <div className="fg"><label>Stop Loss</label><input type="number" step="any" value={ef.sl} onChange={e=>ue("sl",e.target.value)} style={{borderColor:ef.sl?"rgba(239,68,68,.5)":""}}/></div>
              <div className="fg"><label>Take Profit</label><input type="number" step="any" value={ef.tp} onChange={e=>ue("tp",e.target.value)} style={{borderColor:ef.tp?"rgba(16,185,129,.5)":""}}/></div>
            </div>
            {/* Exit */}
            <div className="f2">
              <div className="fg"><label>Exit Price <span style={{color:"var(--ac)",fontSize:9}}>(empty = open)</span></label><input type="number" step="any" value={ef.exit} onChange={e=>ue("exit",e.target.value)}/></div>
              <div className="fg"><label>Open Time</label><input type="datetime-local" value={ef.openTime} onChange={e=>ue("openTime",e.target.value)}/></div>
            </div>
            {ef.exit.trim()!==""&&(
              <div className="fg"><label>Close Time</label><input type="datetime-local" value={ef.closeTime} onChange={e=>ue("closeTime",e.target.value)}/></div>
            )}
            {/* Strategy + Emotion */}
            <div className="f2">
              <div className="fg">
                <label>Strategy</label>
                <select value={ef.strategy} onChange={e=>ue("strategy",e.target.value)}>
                  {STRATS.map(s=><option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="fg">
                <label>Emotional State</label>
                <select value={ef.emotion} onChange={e=>ue("emotion",e.target.value)} style={{color:EC[ef.emotion]}}>
                  {EMOTIONS.map(em=><option key={em} value={em} style={{color:EC[em]}}>{em}</option>)}
                </select>
              </div>
            </div>
            {/* Notes */}
            <div className="fg">
              <label>Journal Notes</label>
              <textarea value={ef.notes} onChange={e=>ue("notes",e.target.value)} style={{minHeight:80}}/>
            </div>
            {/* Tags */}
            <div className="fg">
              <label>Tags</label>
              <input type="text" value={ef.tags} onChange={e=>ue("tags",e.target.value)} placeholder="H4, breakout, london"/>
            </div>
            <div style={{display:"flex",gap:8,justifyContent:"flex-end",marginTop:6}}>
              <button className="btn sec" onClick={()=>setEditT(null)}>Cancel</button>
              <button className="btn grn" style={{minWidth:130}} onClick={saveEdit}>
                <Ic n="save" s={13}/> Save Changes
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

/* ══════════════════════════════════
   PAGE: JOURNAL
══════════════════════════════════ */
const Journal = ({ trades, setPage }) => {
  const [fe,setFe]=useState(""); const [fs,setFs]=useState(""); const [fr,setFr]=useState("");
  const [det,setDet]=useState(null);

  const list = trades.filter(t=>{
    const hasNote=t.notes&&t.notes.trim();
    const em=!fe||t.emotion===fe;
    const st=!fs||t.strategy===fs;
    const rs=!fr||(fr==="win"&&t.profit>0)||(fr==="loss"&&t.profit<0)||(fr==="open"&&t.status==="OPEN");
    return hasNote&&em&&st&&rs;
  }).sort((a,b)=>new Date(b.openTime)-new Date(a.openTime));

  const totalWithNotes=trades.filter(t=>t.notes&&t.notes.trim()).length;

  return (
    <div className="fade">
      {/* Info */}
      <div style={{background:"var(--acd)",border:"1px solid rgba(37,99,235,.25)",borderRadius:"var(--r)",padding:"10px 14px",marginBottom:14,fontSize:11,color:"#93c5fd",display:"flex",alignItems:"center",gap:8}}>
        <Ic n="info" s={14}/>
        Notes you write in <strong style={{cursor:"pointer",textDecoration:"underline"}} onClick={()=>setPage("add")}>Add Trade</strong> automatically appear here. {totalWithNotes} journal entries total.
      </div>

      {/* Emotion stats */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:16}}>
        {["CONFIDENT","GREEDY","FEARFUL","REVENGE"].map(em=>{
          const ts=trades.filter(t=>t.emotion===em&&t.status==="CLOSED");
          const pl=ts.reduce((a,t)=>a+(t.profit||0),0);
          const wr=ts.length?Math.round(ts.filter(t=>t.profit>0).length/ts.length*100):0;
          return(
            <div key={em} className="card" style={{padding:10,borderLeft:`3px solid ${EC[em]}`}}>
              <div style={{fontSize:9,color:EC[em],fontWeight:700,marginBottom:3}}>{em}</div>
              <div style={{fontFamily:"var(--mono)",fontSize:13,fontWeight:700,color:pl>=0?"var(--gn)":"var(--rd)"}}>{pl>=0?"+$":"-$"}{Math.abs(pl).toFixed(0)}</div>
              <div style={{fontSize:9,color:"var(--t3)",marginTop:2}}>{ts.length} trades · {wr}% WR</div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap",alignItems:"center"}}>
        <select value={fe} onChange={e=>setFe(e.target.value)} style={{width:138}}>
          <option value="">All Emotions</option>
          {EMOTIONS.map(em=><option key={em} style={{color:EC[em]}}>{em}</option>)}
        </select>
        <select value={fs} onChange={e=>setFs(e.target.value)} style={{width:158}}>
          <option value="">All Strategies</option>
          {STRATS.map(s=><option key={s}>{s}</option>)}
        </select>
        <select value={fr} onChange={e=>setFr(e.target.value)} style={{width:115}}>
          <option value="">All Results</option>
          <option value="win">Wins ✅</option>
          <option value="loss">Losses ❌</option>
          <option value="open">Open 🔓</option>
        </select>
        <span style={{fontSize:10,color:"var(--t3)"}}>{list.length} entries</span>
      </div>

      {/* Cards */}
      {list.length===0?(
        <div className="em">
          <div className="em-i">📓</div>
          <p style={{marginBottom:12}}>{totalWithNotes===0?"No journal entries yet. Add notes when logging trades.":"No entries match your filters."}</p>
          {totalWithNotes===0&&<button className="btn pri" onClick={()=>setPage("add")}><Ic n="add" s={14}/>Log Trade with Notes</button>}
        </div>
      ):list.map(t=>(
        <div key={t.id} className="jc" onClick={()=>setDet(t)}>
          <div className="jc-t">
            <div>
              <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:3}}>
                <span className="jc-p">{t.pair}</span>
                <span className={`bx ${t.dir.toLowerCase()}`}>{t.dir}</span>
                <span className={`bx ${t.status.toLowerCase()}`}>{t.status}</span>
              </div>
              <div className="jc-d">{new Date(t.openTime).toLocaleDateString("en-US",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}</div>
            </div>
            <div style={{textAlign:"right",flexShrink:0}}>
              {t.profit!==null
                ?<div style={{fontFamily:"var(--mono)",fontSize:14,fontWeight:700,color:t.profit>=0?"var(--gn)":"var(--rd)"}}>{fP(t.profit)}</div>
                :<div style={{fontSize:10,color:"var(--t3)"}}>Open</div>}
              {t.pips!==null&&<div style={{fontSize:9,color:"var(--t2)",marginTop:2}}>{fPip(t.pips)} pips</div>}
            </div>
          </div>
          <div className="jc-n">{t.notes.length>200?t.notes.slice(0,200)+"…":t.notes}</div>
          <div className="jc-g">
            <span className="bx" style={{background:`${EC[t.emotion]}18`,color:EC[t.emotion]}}>{t.emotion}</span>
            {t.strategy&&<span className="bx" style={{background:"var(--acd)",color:"#93c5fd"}}>{t.strategy}</span>}
            {t.rrr>0&&<span className="bx" style={{background:"rgba(100,140,200,.1)",color:"var(--t2)"}}>RRR 1:{t.rrr}</span>}
            {t.tags&&t.tags.split(",").map(g=>g.trim()).filter(Boolean).slice(0,3).map(g=><span key={g} className="bx" style={{background:"var(--bg3)",color:"var(--t3)"}}>{g}</span>)}
          </div>
        </div>
      ))}

      <Modal open={!!det} onClose={()=>setDet(null)} title={det?`📓 ${det.pair} Journal`:""}>
        {det&&(
          <div>
            <div style={{display:"flex",gap:6,marginBottom:14,flexWrap:"wrap"}}>
              <span className={`bx ${det.dir.toLowerCase()}`}>{det.dir}</span>
              <span className="bx pair">{det.pair}</span>
              <span className={`bx ${det.status.toLowerCase()}`}>{det.status}</span>
              <span className="bx" style={{background:`${EC[det.emotion]}18`,color:EC[det.emotion]}}>{det.emotion}</span>
              {det.strategy&&<span className="bx" style={{background:"var(--acd)",color:"#93c5fd"}}>{det.strategy}</span>}
            </div>
            <div className="f2" style={{marginBottom:12}}>
              {[["Entry",det.entry],["Exit",det.exit??"Open"],["Lots",det.lots],["P/L",det.profit!==null?fP(det.profit):"—"],["Pips",det.pips!==null?fPip(det.pips):"—"],["RRR",det.rrr?`1:${det.rrr}`:"—"]].map(([l,v])=>(
                <div key={l} className="fg"><label>{l}</label><div style={{fontFamily:"var(--mono)",fontSize:12,paddingTop:4,color:"var(--t1)"}}>{v}</div></div>
              ))}
            </div>
            <div className="fg">
              <label>Journal Notes</label>
              <div style={{background:"var(--bg2)",border:"1px solid var(--bd)",borderRadius:"var(--r)",padding:12,fontSize:12,color:"var(--t2)",lineHeight:1.8,marginTop:4,whiteSpace:"pre-wrap",minHeight:80}}>{det.notes}</div>
            </div>
            {det.tags&&<div style={{marginTop:10,display:"flex",gap:5,flexWrap:"wrap"}}>{det.tags.split(",").map(t=>t.trim()).filter(Boolean).map(t=><span key={t} className="bx" style={{background:"var(--bg3)",color:"var(--t2)"}}>{t}</span>)}</div>}
          </div>
        )}
      </Modal>
    </div>
  );
};

/* ══════════════════════════════════
   PAGE: PIP CALCULATOR
══════════════════════════════════ */
const PipCalc = () => {
  const [tab,setTab]=useState("pip");
  const [pip,setPip]=useState({pair:"EURUSD",dir:"BUY",entry:"1.10000",exit:"1.10450"});
  const [lot,setLot]=useState({pair:"EURUSD",bal:"10000",risk:"1",sl:"20"});
  const [plc,setPlc]=useState({pair:"EURUSD",dir:"BUY",entry:"1.10000",exit:"1.10450",lots:"0.50"});
  const [rrc,setRrc]=useState({pair:"EURUSD",dir:"BUY",entry:"1.10000",sl:"1.09800",tp:"1.10400"});

  const pR=pip.entry&&pip.exit?{pips:Pip.count(pip.pair,pip.dir,+pip.entry,+pip.exit),sz:Pip.size(pip.pair)}:null;
  const lR=lot.bal&&lot.risk&&lot.sl?{lots:Pip.lots(lot.pair,+lot.bal,+lot.risk,+lot.sl),dollar:+lot.bal*+lot.risk/100}:null;
  const plR=plc.entry&&plc.exit&&plc.lots?{pl:Pip.pl(plc.pair,plc.dir,+plc.entry,+plc.exit,+plc.lots),pips:Pip.count(plc.pair,plc.dir,+plc.entry,+plc.exit)}:null;
  const rrR=rrc.entry&&rrc.sl&&rrc.tp?{ratio:Pip.rrr(rrc.pair,rrc.dir,+rrc.entry,+rrc.sl,+rrc.tp),slP:Math.abs(Pip.count(rrc.pair,rrc.dir,+rrc.entry,+rrc.sl)),tpP:Math.abs(Pip.count(rrc.pair,rrc.dir,+rrc.entry,+rrc.tp))}:null;

  const TABS=[["pip","Pip Counter"],["lot","Lot Size"],["pl","P/L Calc"],["rrr","Risk/Reward"]];
  const P=(v)=>({pair:v.pair,onChange:e=>setPip(x=>({...x,pair:e.target.value}))});

  return (
    <div className="fade" style={{maxWidth:640}}>
      <div className="card mb" style={{fontSize:11,color:"#93c5fd",lineHeight:1.7}}>
        <strong>📘 Pip Rules — </strong>
        <span style={{color:"var(--t2)"}}>Standard (EURUSD): <strong style={{color:"var(--ac2)"}}>0.0001</strong> · JPY (USDJPY): <strong style={{color:"var(--ac2)"}}>0.01</strong> · Gold (XAUUSD): <strong style={{color:"var(--ac2)"}}>0.01</strong></span>
      </div>
      <div className="tabs">{TABS.map(([k,l])=><button key={k} className={`tab ${tab===k?"on":""}`} onClick={()=>setTab(k)}>{l}</button>)}</div>

      {tab==="pip"&&(
        <div className="card">
          <div className="ch"><div className="ct">📐 Pip Counter</div></div>
          <div className="f2">
            <div className="fg"><label>Pair</label><select value={pip.pair} onChange={e=>setPip(x=>({...x,pair:e.target.value}))}>{PAIRS.map(p=><option key={p}>{p}</option>)}</select></div>
            <div className="fg"><label>Direction</label><select value={pip.dir} onChange={e=>setPip(x=>({...x,dir:e.target.value}))}><option>BUY</option><option>SELL</option></select></div>
            <div className="fg"><label>Entry Price</label><input type="number" step="any" value={pip.entry} onChange={e=>setPip(x=>({...x,entry:e.target.value}))}/></div>
            <div className="fg"><label>Exit Price</label><input type="number" step="any" value={pip.exit} onChange={e=>setPip(x=>({...x,exit:e.target.value}))}/></div>
          </div>
          {pR&&<div className="cb"><div className="cg">
            <div className="ci"><div className="cl">Pips</div><div className="cv" style={{color:pR.pips>=0?"var(--gn)":"var(--rd)"}}>{pR.pips>=0?"+":""}{pR.pips}</div></div>
            <div className="ci"><div className="cl">Pip Size</div><div className="cv" style={{fontSize:14,color:"var(--t2)"}}>{pR.sz}</div></div>
          </div></div>}
        </div>
      )}

      {tab==="lot"&&(
        <div className="card">
          <div className="ch"><div className="ct">💰 Lot Size Calculator</div></div>
          <div style={{fontSize:10,color:"var(--t3)",marginBottom:12}}>Formula: Dollar Risk = Balance × Risk% → Lots = Dollar Risk ÷ (SL pips × $10/pip)</div>
          <div className="f2">
            <div className="fg"><label>Pair</label><select value={lot.pair} onChange={e=>setLot(x=>({...x,pair:e.target.value}))}>{PAIRS.map(p=><option key={p}>{p}</option>)}</select></div>
            <div className="fg"><label>Account Balance ($)</label><input type="number" value={lot.bal} onChange={e=>setLot(x=>({...x,bal:e.target.value}))}/></div>
            <div className="fg"><label>Risk % per Trade</label><input type="number" step="0.1" value={lot.risk} onChange={e=>setLot(x=>({...x,risk:e.target.value}))}/></div>
            <div className="fg"><label>SL Distance (pips)</label><input type="number" value={lot.sl} onChange={e=>setLot(x=>({...x,sl:e.target.value}))}/></div>
          </div>
          {lR&&<div className="cb"><div className="cg">
            <div className="ci"><div className="cl">Recommended Lots</div><div className="cv" style={{color:"var(--ac2)"}}>{lR.lots}</div></div>
            <div className="ci"><div className="cl">Dollar Risk</div><div className="cv" style={{color:"var(--rd)"}}>${lR.dollar.toFixed(2)}</div></div>
          </div></div>}
        </div>
      )}

      {tab==="pl"&&(
        <div className="card">
          <div className="ch"><div className="ct">💵 Profit / Loss Calculator</div></div>
          <div className="f2">
            <div className="fg"><label>Pair</label><select value={plc.pair} onChange={e=>setPlc(x=>({...x,pair:e.target.value}))}>{PAIRS.map(p=><option key={p}>{p}</option>)}</select></div>
            <div className="fg"><label>Direction</label><select value={plc.dir} onChange={e=>setPlc(x=>({...x,dir:e.target.value}))}><option>BUY</option><option>SELL</option></select></div>
            <div className="fg"><label>Entry</label><input type="number" step="any" value={plc.entry} onChange={e=>setPlc(x=>({...x,entry:e.target.value}))}/></div>
            <div className="fg"><label>Exit</label><input type="number" step="any" value={plc.exit} onChange={e=>setPlc(x=>({...x,exit:e.target.value}))}/></div>
            <div className="fg"><label>Lot Size</label><input type="number" step="0.01" value={plc.lots} onChange={e=>setPlc(x=>({...x,lots:e.target.value}))}/></div>
          </div>
          {plR&&<div className="cb"><div className="cg">
            <div className="ci"><div className="cl">Profit / Loss</div><div className="cv" style={{fontSize:24,color:plR.pl>=0?"var(--gn)":"var(--rd)"}}>{fP(plR.pl)}</div></div>
            <div className="ci"><div className="cl">Pips</div><div className="cv" style={{color:plR.pips>=0?"var(--gn)":"var(--rd)"}}>{fPip(plR.pips)}</div></div>
          </div></div>}
        </div>
      )}

      {tab==="rrr"&&(
        <div className="card">
          <div className="ch"><div className="ct">⚖️ Risk / Reward Ratio</div></div>
          <div className="f2">
            <div className="fg"><label>Pair</label><select value={rrc.pair} onChange={e=>setRrc(x=>({...x,pair:e.target.value}))}>{PAIRS.map(p=><option key={p}>{p}</option>)}</select></div>
            <div className="fg"><label>Direction</label><select value={rrc.dir} onChange={e=>setRrc(x=>({...x,dir:e.target.value}))}><option>BUY</option><option>SELL</option></select></div>
            <div className="fg"><label>Entry Price</label><input type="number" step="any" value={rrc.entry} onChange={e=>setRrc(x=>({...x,entry:e.target.value}))}/></div>
            <div className="fg"><label>Stop Loss</label><input type="number" step="any" value={rrc.sl} onChange={e=>setRrc(x=>({...x,sl:e.target.value}))}/></div>
            <div className="fg" style={{gridColumn:"1/-1"}}><label>Take Profit</label><input type="number" step="any" value={rrc.tp} onChange={e=>setRrc(x=>({...x,tp:e.target.value}))}/></div>
          </div>
          {rrR&&<div className="cb"><div className="cg">
            <div className="ci"><div className="cl">Risk/Reward</div><div className="cv" style={{color:rrR.ratio>=2?"var(--gn)":"var(--gd)"}}>{`1 : ${rrR.ratio}`}</div></div>
            <div className="ci"><div className="cl">SL Pips</div><div className="cv neg">{rrR.slP}</div></div>
            <div className="ci"><div className="cl">TP Pips</div><div className="cv pos">{rrR.tpP}</div></div>
            <div className="ci"><div className="cl">Verdict</div><div style={{fontSize:12,fontWeight:700,color:rrR.ratio>=3?"var(--gn)":rrR.ratio>=2?"#86efac":"var(--gd)",marginTop:3}}>{rrR.ratio>=3?"🔥 Excellent":rrR.ratio>=2?"✅ Good":"⚠️ Too Low"}</div></div>
          </div></div>}
        </div>
      )}
    </div>
  );
};

/* ══════════════════════════════════
   PAGE: ANALYTICS
══════════════════════════════════ */
const Analytics = ({ trades }) => {
  const cl=trades.filter(t=>t.status==="CLOSED");
  const monthly=[{m:"Jan",pl:705},{m:"Feb",pl:320},{m:"Mar",pl:-80},{m:"Apr",pl:430},{m:"May",pl:-210},{m:"Jun",pl:190}];
  const strats=STRATS.slice(0,4).map(s=>{const ts=cl.filter(t=>t.strategy===s);const pl=ts.reduce((a,t)=>a+t.profit,0);const ws=ts.filter(t=>t.profit>0).length;return{s,pl,n:ts.length,wr:ts.length?Math.round(ws/ts.length*100):0};});
  const pairs=PAIRS.map(p=>{const ts=cl.filter(t=>t.pair===p);const pl=ts.reduce((a,t)=>a+t.profit,0);const ws=ts.filter(t=>t.profit>0).length;const pips=ts.reduce((a,t)=>a+(t.pips||0),0);return{p,pl,n:ts.length,wr:ts.length?Math.round(ws/ts.length*100):0,pips};}).filter(d=>d.n>0).sort((a,b)=>b.pl-a.pl);
  let pk=10000;const dd=EQ.map(d=>{if(d.b>pk)pk=d.b;return{d:d.d,dd:-((pk-d.b)/pk*100).toFixed(2)};});

  return (
    <div className="fade">
      <div className="card mb">
        <div className="ch"><div className="ct">📅 Monthly P&L</div></div>
        <ResponsiveContainer width="100%" height={190}>
          <BarChart data={monthly}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,140,200,.1)"/>
            <XAxis dataKey="m" stroke="var(--t3)" tick={{fontSize:9,fill:"var(--t3)"}}/>
            <YAxis stroke="var(--t3)" tick={{fontSize:9,fill:"var(--t3)"}} tickFormatter={v=>`$${v}`}/>
            <Tooltip content={<TT/>}/>
            <Bar dataKey="pl" name="P/L" radius={[4,4,0,0]}>{monthly.map((d,i)=><Cell key={i} fill={d.pl>=0?"#10b981":"#ef4444"}/>)}</Bar>
            <ReferenceLine y={0} stroke="rgba(255,255,255,.15)"/>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="g2">
        <div className="card">
          <div className="ch"><div className="ct">🎯 Strategy Performance</div></div>
          {strats.filter(d=>d.n>0).length===0?<div className="em"><p>No strategy data yet</p></div>:
            strats.filter(d=>d.n>0).map(d=>(
              <div key={d.s} style={{paddingBottom:10,marginBottom:10,borderBottom:"1px solid var(--bd)"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:11,fontWeight:600}}>{d.s}</span><span className={d.pl>=0?"pos":"neg"}>{d.pl>=0?"+$":"-$"}{Math.abs(d.pl)}</span></div>
                <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:"var(--t3)",marginBottom:4}}><span>{d.n} trades</span><span>{d.wr}% WR</span></div>
                <div className="bt"><div className="bf" style={{width:`${d.wr}%`,background:d.wr>=60?"var(--gn)":"var(--gd)"}}/></div>
              </div>
            ))}
        </div>
        <div className="card">
          <div className="ch"><div className="ct">📉 Drawdown</div></div>
          <ResponsiveContainer width="100%" height={185}>
            <AreaChart data={dd}>
              <defs><linearGradient id="dd" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4}/><stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
              </linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,140,200,.1)"/>
              <XAxis dataKey="d" stroke="var(--t3)" tick={{fontSize:9,fill:"var(--t3)"}}/>
              <YAxis stroke="var(--t3)" tick={{fontSize:9,fill:"var(--t3)"}} tickFormatter={v=>`${v}%`}/>
              <Tooltip content={<TT/>}/>
              <Area type="monotone" dataKey="dd" name="DD%" stroke="#ef4444" fill="url(#dd)" strokeWidth={2}/>
              <ReferenceLine y={0} stroke="rgba(255,255,255,.15)"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="card" style={{padding:0}}>
        <div style={{padding:"12px 14px",borderBottom:"1px solid var(--bd)"}}><div className="ct">💹 Pair Breakdown</div></div>
        <div className="tw">
          <table>
            <thead><tr><th>Pair</th><th>Trades</th><th>Win Rate</th><th>Pips</th><th>P/L</th></tr></thead>
            <tbody>
              {pairs.map(d=>(
                <tr key={d.p}>
                  <td><span className="bx pair">{d.p}</span></td>
                  <td className="mono">{d.n}</td>
                  <td><div style={{display:"flex",alignItems:"center",gap:6}}><div className="bt" style={{width:45,margin:0}}><div className="bf" style={{width:`${d.wr}%`,background:"var(--gn)"}}/></div><span className="mono">{d.wr}%</span></div></td>
                  <td className={d.pips>=0?"pos":"neg"}>{d.pips>=0?"+":""}{d.pips.toFixed(1)}</td>
                  <td className={d.pl>=0?"pos":"neg"}>{d.pl>=0?"+$":"-$"}{Math.abs(d.pl)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {pairs.length===0&&<div className="em"><p>No closed trades yet</p></div>}
        </div>
      </div>
    </div>
  );
};

/* ══════════════════════════════════
   PAGE: RISK MANAGER
══════════════════════════════════ */
const RiskMgr = ({ trades }) => {
  const [s,setS]=useState({maxD:3,maxDD:15,rpt:1,maxO:5});
  const [saved,setSaved]=useState(false);
  const BAL=10000;
  const op=trades.filter(t=>t.status==="OPEN");
  const todayL=Math.abs(trades.filter(t=>t.status==="CLOSED"&&t.profit<0).reduce((a,t)=>a+t.profit,0)*0.1);
  const maxDD=1.95;

  const save=()=>{setSaved(true);setTimeout(()=>setSaved(false),2500);};

  return (
    <div className="fade">
      {saved&&<div className="success-banner" style={{marginBottom:16}}><div className="sb-icon">✅</div><div><div className="sb-title">Risk settings saved</div><div className="sb-sub">Rules applied to all future trades</div></div></div>}
      <div className="g2">
        <div className="card">
          <div className="ch"><div className="ct">⚙️ Risk Rules</div></div>
          {[["Max Daily Loss",  "maxD", 0.5,20,0.5,"%"],
            ["Max Drawdown",    "maxDD",1,50,1,  "%"],
            ["Risk Per Trade",  "rpt",  0.1,5, 0.1,"%"],
            ["Max Open Trades", "maxO", 1,  20,1,  ""]].map(([l,k,mn,mx,st,u])=>(
            <div key={k} style={{marginBottom:16}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:5,fontSize:11}}>
                <span style={{color:"var(--t2)"}}>{l}</span>
                <span style={{fontFamily:"var(--mono)",color:"var(--ac2)",fontWeight:700}}>{s[k]}{u}</span>
              </div>
              <input type="range" min={mn} max={mx} step={st} value={s[k]} onChange={e=>setS(x=>({...x,[k]:parseFloat(e.target.value)}))} style={{width:"100%"}}/>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:9,color:"var(--t3)",marginTop:2}}><span>{mn}{u}</span><span>{mx}{u}</span></div>
            </div>
          ))}
          <button className="btn grn fw" type="button" onClick={save}>Save Risk Settings</button>
        </div>
        <div>
          <div className="card mb">
            <div className="ch"><div className="ct">📊 Live Status</div></div>
            {[["Daily Loss",   `$${todayL.toFixed(2)} / $${(BAL*s.maxD/100).toFixed(0)}`,todayL/(BAL*s.maxD/100)*100, todayL>BAL*s.maxD/100*.8?"var(--rd)":"var(--gn)"],
              ["Max Drawdown", `${maxDD}% / ${s.maxDD}%`,  maxDD/s.maxDD*100, maxDD>s.maxDD*.8?"var(--rd)":"var(--gn)"],
              ["Open Trades",  `${op.length} / ${s.maxO}`, op.length/s.maxO*100, op.length>=s.maxO?"var(--rd)":"var(--gn)"]].map(([l,v,pct,c])=>(
              <div className="rr" key={l}>
                <div className="ri"><span style={{color:"var(--t2)"}}>{l}</span><span style={{fontFamily:"var(--mono)",color:c}}>{v}</span></div>
                <div className="bt"><div className="bf" style={{width:`${Math.min(pct,100)}%`,background:c}}/></div>
              </div>
            ))}
          </div>
          <div className="card">
            <div className="ch"><div className="ct">🔔 Alerts</div></div>
            <div className="al ok"><Ic n="check" s={13}/>Risk per trade within {s.rpt}% limit</div>
            <div className="al ok"><Ic n="check" s={13}/>Daily loss limit not reached</div>
            <div className="al warn"><Ic n="warn" s={13}/>2 trades this week below 1:2 RRR</div>
            <div className="al ok"><Ic n="check" s={13}/>Drawdown within {s.maxDD}% limit</div>
            {op.length>=s.maxO&&<div className="al err"><Ic n="warn" s={13}/>Max open trades reached!</div>}
          </div>
        </div>
      </div>
      <div className="card">
        <div className="ch"><div className="ct">🧮 Quick Sizer — {s.rpt}% risk · $10,000</div></div>
        <div className="g5">
          {[10,15,20,30,50].map(sp=>(
            <div key={sp} style={{background:"var(--bg2)",borderRadius:"var(--r)",padding:"9px 10px",textAlign:"center"}}>
              <div style={{fontSize:9,color:"var(--t3)",marginBottom:3}}>{sp} pip SL</div>
              <div style={{fontFamily:"var(--mono)",fontSize:14,fontWeight:700,color:"var(--ac2)"}}>{Pip.lots("EURUSD",BAL,s.rpt,sp)} lots</div>
              <div style={{fontSize:9,color:"var(--t2)",marginTop:2}}>${(BAL*s.rpt/100).toFixed(0)} risk</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ══════════════════════════════════
   PAGE: STRATEGIES
══════════════════════════════════ */
const Strategies = ({ trades }) => {
  const DEFS=[
    {n:"Price Action",   d:"Pure price structure — no indicators. Support/resistance, candlestick patterns.",  rules:["Only trade major structure levels","Wait for confirmation candle","Min 1:2 RRR required","No trading 30min before news"],tf:["H1","H4","D1"]},
    {n:"Breakout Retest",d:"Enter on confirmed breakout of key level, wait for retest.",                         rules:["Candle CLOSE beyond level","Enter on successful retest","SL behind broken level","Volume confirmation"],tf:["H4","D1"]},
    {n:"Trend Following",d:"Trade HTF trend direction using EMAs and pullbacks.",                                rules:["Confirm trend on D1 first","Trade pullbacks only","20/50 EMA for entries","Trail SL with trend"],tf:["H1","H4"]},
    {n:"Supply & Demand",d:"Identify institutional order blocks; enter on revisit with tight stops.",            rules:["Fresh (untested) zones only","Enter at 50% of zone","SL beyond zone + buffer","Look for imbalance"],tf:["H1","H4","D1"]},
  ];
  const cl=trades.filter(t=>t.status==="CLOSED");
  const getSt=n=>{const ts=cl.filter(t=>t.strategy===n);const ws=ts.filter(t=>t.profit>0).length;return{n:ts.length,wr:ts.length?Math.round(ws/ts.length*100):0,pl:ts.reduce((a,t)=>a+t.profit,0)};};

  return (
    <div className="fade">
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        {DEFS.map(def=>{
          const st=getSt(def.n);
          return(
            <div key={def.n} className="stc">
              <div style={{fontSize:13,fontWeight:700,marginBottom:4}}>{def.n}</div>
              <div style={{fontSize:11,color:"var(--t2)",lineHeight:1.5,marginBottom:12}}>{def.d}</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:6,marginBottom:12}}>
                {[["Trades",st.n,"var(--t1)"],["Win Rate",`${st.wr}%`,st.wr>=60?"var(--gn)":"var(--gd)"],["P/L",st.pl>=0?`+$${st.pl}`:`-$${Math.abs(st.pl)}`,st.pl>=0?"var(--gn)":"var(--rd)"]].map(([l,v,c])=>(
                  <div key={l} className="stc-s"><div className="l">{l}</div><div className="v" style={{color:c}}>{v}</div></div>
                ))}
              </div>
              <div style={{marginBottom:10}}>
                <div style={{fontSize:9,color:"var(--t3)",textTransform:"uppercase",letterSpacing:1,marginBottom:5,fontWeight:700}}>Rules</div>
                {def.rules.map(r=><div key={r} className="stc-r"><span style={{color:"var(--gn)",flexShrink:0}}>→</span>{r}</div>)}
              </div>
              <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
                {def.tf.map(t=><span key={t} className="bx" style={{background:"var(--acd)",color:"#93c5fd"}}>{t}</span>)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ══════════════════════════════════
   ROOT APP
══════════════════════════════════ */
const NAV=[
  {id:"dashboard", label:"Dashboard",  icon:"dashboard", sec:"Main"},
  {id:"add",       label:"Add Trade",  icon:"add",       sec:"Main"},
  {id:"trades",    label:"Trade Log",  icon:"trades",    sec:"Main"},
  {id:"journal",   label:"Journal",    icon:"journal",   sec:"Main"},
  {id:"calculator",label:"Pip Calc",   icon:"calc",      sec:"Tools"},
  {id:"analytics", label:"Analytics",  icon:"analytics", sec:"Tools"},
  {id:"risk",      label:"Risk Mgr",   icon:"risk",      sec:"Tools"},
  {id:"strategies",label:"Strategies", icon:"strategy",  sec:"Tools"},
];
const TITLES={dashboard:"Dashboard",add:"Add Trade",trades:"Trade Log",journal:"Journal",calculator:"Pip Calculator",analytics:"Analytics",risk:"Risk Manager",strategies:"Strategies"};

/* Theme Picker component — lives inside topbar */
const ThemePicker = ({ themeKey, setThemeKey }) => {
  const [open, setOpen] = useState(false);
  const th = THEMES[themeKey];
  return (
    <div style={{position:"relative"}}>
      <button className="theme-btn" onClick={()=>setOpen(o=>!o)}>
        <span>{th.emoji}</span>
        <span>{th.label}</span>
        <span style={{fontSize:9,color:"var(--t3)",marginLeft:2}}>▼</span>
      </button>
      {open && (
        <div className="theme-panel" onClick={e=>e.stopPropagation()}>
          <div style={{fontSize:10,fontWeight:700,color:"var(--t3)",textTransform:"uppercase",letterSpacing:1.5,marginBottom:10}}>🎨 Choose Theme</div>
          {Object.entries(THEMES).map(([key,th])=>(
            <div key={key} className={`theme-opt ${themeKey===key?"active":""}`}
              onClick={()=>{setThemeKey(key);setOpen(false);}}>
              <div className="theme-swatch" style={{background:`linear-gradient(135deg,${th.bg1},${th.ac})`}}>
                {th.emoji}
              </div>
              <div>
                <div className="theme-name">{th.label}</div>
                <div className="theme-sub" style={{display:"flex",gap:6,marginTop:3}}>
                  {[th.ac,th.gn,th.rd,th.gd].map((c,i)=>(
                    <div key={i} style={{width:10,height:10,borderRadius:"50%",background:c}}/>
                  ))}
                </div>
              </div>
              {themeKey===key && <span style={{marginLeft:"auto",color:"var(--ac)",fontSize:14}}>✓</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function App() {
  const [page,    setPage]    = useState("dashboard");
  const [trades,  setTrades]  = useState(SEED);
  const [themeKey,setThemeKey]= useState("midnight");
  const [sbOpen,  setSbOpen]  = useState(true);

  const addTrade   = useCallback(t   => setTrades(ts=>[t,...ts]),  []);
  const deleteTrade= useCallback(id  => setTrades(ts=>ts.filter(t=>t.id!==id)), []);
  const editTrade  = useCallback(upd => setTrades(ts=>ts.map(t=>t.id===upd.id?upd:t)), []);

  const cl  = trades.filter(t=>t.status==="CLOSED");
  const tPL = cl.reduce((a,t)=>a+t.profit,0);

  const themeVars = `:root{${buildThemeCSS(THEMES[themeKey])}}`;

  return(
    <>
      <style>{CSS}</style>
      <style>{themeVars}</style>
      <div className="app">

        {/* ══ SIDEBAR ══ */}
        <aside className={`sb${sbOpen?"":" collapsed"}`}>

          {/* Logo */}
          <div className="sb-logo">
            <div className="sb-logo-icon">📈</div>
            <div style={{flex:1,minWidth:0}}>
              <div className="sb-brand">FOREXTRACKER</div>
              <div className="sb-sub">Pro Trading Suite</div>
            </div>
          </div>

          {/* Nav */}
          <nav className="sb-nav">
            {["Main","Tools"].map(sec=>(
              <div key={sec}>
                <div className="sb-sec">{sec}</div>
                {NAV.filter(n=>n.sec===sec).map(n=>(
                  <button
                    key={n.id}
                    className={`nb ${page===n.id?"on":""}`}
                    onClick={()=>setPage(n.id)}
                    title={!sbOpen ? n.label : ""}
                  >
                    <Ic n={n.icon} s={14}/>
                    <span className="nb-label">{n.label}</span>
                    {/* Tooltip shown only when collapsed */}
                    <span className="nb-tip">{n.label}</span>
                  </button>
                ))}
              </div>
            ))}
          </nav>

          {/* Theme dots */}
          <div style={{padding:"8px 10px",borderTop:"1px solid var(--bd)"}}>
            <div className="theme-strip-label" style={{fontSize:9,color:"var(--t3)",textTransform:"uppercase",letterSpacing:1.5,marginBottom:6,fontWeight:700}}>Theme</div>
            <div className="theme-dots" style={{display:"flex",gap:5,flexWrap:"wrap"}}>
              {Object.entries(THEMES).map(([key,th])=>(
                <div key={key} title={th.label} onClick={()=>setThemeKey(key)}
                  style={{
                    width:20,height:20,borderRadius:"50%",cursor:"pointer",flexShrink:0,
                    background:`linear-gradient(135deg,${th.bg1},${th.ac})`,
                    border: themeKey===key ? `2px solid ${th.ac}` : "2px solid transparent",
                    boxShadow: themeKey===key ? `0 0 8px ${th.ac}80` : "none",
                    transition:"all .15s",
                  }}
                />
              ))}
            </div>
            {/* Collapsed: single active dot */}
            {!sbOpen && (
              <div style={{display:"flex",justifyContent:"center",marginTop:4}}>
                <div style={{
                  width:22,height:22,borderRadius:"50%",cursor:"pointer",
                  background:`linear-gradient(135deg,${THEMES[themeKey].bg1},${THEMES[themeKey].ac})`,
                  border:`2px solid ${THEMES[themeKey].ac}`,
                  boxShadow:`0 0 10px ${THEMES[themeKey].ac}80`,
                }}/>
              </div>
            )}
          </div>

          {/* User row */}
          <div className="sb-foot">
            <div className="u-row">
              <div className="u-av" style={{flexShrink:0}}>JD</div>
              <div style={{minWidth:0,overflow:"hidden"}}>
                <div className="u-nm">John Doe</div>
                <div className="u-pl" style={{color:tPL>=0?"var(--gn)":"var(--rd)"}}>{tPL>=0?"+$":"-$"}{Math.abs(tPL).toFixed(2)}</div>
              </div>
            </div>
          </div>
        </aside>

        {/* ══ MAIN ══ */}
        <div className="mc">

          {/* Topbar */}
          <div className="tb" style={{position:"relative"}}>
            <div style={{display:"flex",alignItems:"center",gap:10}}>

              {/* ── HAMBURGER TOGGLE BUTTON ── */}
              <button
                className="sb-toggle"
                onClick={()=>setSbOpen(o=>!o)}
                title={sbOpen?"Collapse sidebar":"Expand sidebar"}
              >
                <span className="toggle-icon" style={{fontSize:14,lineHeight:1}}>
                  {sbOpen ? "◀" : "▶"}
                </span>
              </button>

              <div className="tb-title">{TITLES[page]}</div>
              <div style={{fontSize:10,color:"var(--t3)",fontFamily:"var(--mono)"}}>
                {THEMES[themeKey].emoji}
              </div>
            </div>

            <div className="tb-r">
              <div className="ll"><div className="ld"/>MARKET OPEN</div>
              <div className="tb-dt">
                {new Date().toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})}
              </div>
              <ThemePicker themeKey={themeKey} setThemeKey={setThemeKey}/>
            </div>
          </div>

          {/* Pages */}
          <div className="pg">
            {page==="dashboard"   && <Dashboard   trades={trades}  setPage={setPage}/>}
            {page==="add"         && <AddTrade    onAdd={addTrade}  setPage={setPage}/>}
            {page==="trades"      && <TradeLog    trades={trades}  onDelete={deleteTrade} onEdit={editTrade}/>}
            {page==="journal"     && <Journal     trades={trades}  setPage={setPage}/>}
            {page==="calculator"  && <PipCalc/>}
            {page==="analytics"   && <Analytics   trades={trades}/>}
            {page==="risk"        && <RiskMgr     trades={trades}/>}
            {page==="strategies"  && <Strategies  trades={trades}/>}
          </div>
        </div>
      </div>
    </>
  );
}
