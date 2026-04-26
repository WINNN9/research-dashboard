"use client";
import { useState, useEffect, useCallback, useRef } from "react";

const STORAGE_KEY = "wd-tracker-v1";

// ── Point system ──────────────────────────────────────────────────────────────
function calcPoints(p) {
  const overall = calcOverall(p);
  let pts = 0;
  pts += overall >= 8 ? 2 : overall >= 7 ? 1 : 0;
  pts += p.teamScore >= 8 ? 2 : p.teamScore >= 7 ? 1 : 0;
  pts += p.backerTier === 1 ? 2 : p.backerTier === 2 ? 1 : 0;
  const raise = parseFloat((p.raise || "0").replace(/[$M+]/g, "")) || 0;
  pts += raise >= 10 ? 1 : 0;
  pts += !p.hasToken ? 1 : 0;
  pts += ["High","Medium"].includes(p.airdropPotential) ? 1 : 0;
  return pts;
}
function calcOverall(p) {
  return +((p.narrativeFit + p.teamScore + p.tractionScore) / 3).toFixed(1);
}
function isRekomen(p) { return calcPoints(p) >= 7; }

const SECTORS = ["AI x Crypto","DeFi Infra","L1/L2","DePIN","RWA","Gaming","SocialFi","Other"];
const STATUSES = ["Watchlist","Deep Dive","Monitoring","Pass"];
const STAGES   = ["Pre-Seed","Seed","Testnet","Live / Mainnet"];
const AIRDROPS = ["High","Medium","Low","None"];

const blank = (name = "") => ({
  id: Date.now(), name, sector: "", stage: "Seed", chain: "", backers: [], backerTier: 2,
  raise: "", hasToken: false, narrativeFit: 5, teamScore: 5, tractionScore: 5,
  status: "Watchlist", airdropPotential: "Medium", pros: [], cons: [],
  actions: [], notes: "", lastResearched: new Date().toISOString(),
});

// ── Seed data ─────────────────────────────────────────────────────────────────
const SEED = [
  { id:1, name:"QFEX", sector:"DeFi Infra", stage:"Seed", chain:"Off-chain CLOB", backers:["General Catalyst","Y Combinator","Paul Graham","Nexus VP"], backerTier:1, raise:"$9.5M", hasToken:false, narrativeFit:9, teamScore:10, tractionScore:7, status:"Deep Dive", airdropPotential:"Medium", pros:["Ex-Citadel team, paling credible di perps space","$550K revenue pre-raise — PMF nyata","$86T addressable market TradFi perps 24/7"], cons:["Regulasi SEC bisa shutdown kapan saja","Token belum confirmed, bisa pure equity play"], actions:[{task:"Daftar waitlist qfex.com + aktifkan referral 30%",priority:"High"},{task:"Follow CEO Annanay Kapila di X",priority:"Medium"}], notes:"Hyperliquid untuk saham US. General Catalyst + YC + Paul Graham dalam satu round sangat langka.", lastResearched: new Date(Date.now()-86400000*3).toISOString() },
  { id:2, name:"Ritual", sector:"AI x Crypto", stage:"Seed", chain:"Ethereum", backers:["Archetype","Polychain","Robot Ventures"], backerTier:2, raise:"$25M", hasToken:false, narrativeFit:10, teamScore:9, tractionScore:7, status:"Monitoring", airdropPotential:"High", pros:["Team ex-Polychain Capital, sangat credible","AI x Crypto narrative terpanas di 2025-2026","Infernet live di semua EVM chain"], cons:["Token belum ada, timeline TGE belum jelas","Ritual Chain masih invite-only"], actions:[{task:"Join Discord + run Infernet node di testnet",priority:"High"}], notes:"Sovereign AI execution layer. Token belum ada = airdrop window terbuka lebar.", lastResearched: new Date(Date.now()-86400000*2).toISOString() },
  { id:3, name:"Fhenix", sector:"L1/L2", stage:"Seed", chain:"Ethereum L2 (Arbitrum, Base)", backers:["Multicoin Capital","Hack VC","Robot Ventures","Collider Ventures","Bankless Ventures"], backerTier:1, raise:"$22M", hasToken:false, narrativeFit:9, teamScore:8, tractionScore:8, status:"Deep Dive", airdropPotential:"High", pros:["FHE research diterima ACM CCS 2025 sejajar Microsoft/Google/Stanford","500K+ users, 1M+ wallet connects di testnet","Developer encrypt contract dengan 47 baris Solidity saja"], cons:["FHE computationally heavy bisa bottleneck adoption","Kompetisi ketat dari Aztec dan Secret Network"], actions:[{task:"Ikut Testnet 2 di fhenix.io sekarang",priority:"High"},{task:"Join Discord + deploy encrypted smart contract",priority:"High"}], notes:"Bet terkuat FHE narrative. Tech diakui akademis global. Token $FHE belum launch = airdrop window terbuka.", lastResearched: new Date(Date.now()-86400000).toISOString() },
  { id:4, name:"Silhouette", sector:"DeFi Infra", stage:"Seed", chain:"Hyperliquid", backers:["RockawayX","Hivemind","Amber Group","NGC Ventures","Protagonist"], backerTier:2, raise:"$11M", hasToken:false, narrativeFit:9, teamScore:8, tractionScore:8, status:"Deep Dive", airdropPotential:"High", pros:["Dark pool solve problem nyata — whale hunting di Hyperliquid","Open beta sudah live, bisa action sekarang","Growth campaign imminent = window paling early"], cons:["Backers belum Tier 1, belum ada Paradigm/a16z","100% dependent on Hyperliquid ecosystem"], actions:[{task:"Trading di app.silhouette.exchange sekarang",priority:"High"},{task:"Follow @silhouette_ex + join Telegram t.me/silhouette_exchange",priority:"High"}], notes:"Project paling actionable di tracker. Udah live, bisa langsung dipakai hari ini. Token belum ada + campaign imminent.", lastResearched: new Date(Date.now()-86400000/2).toISOString() },
  { id:5, name:"Nava", sector:"AI x Crypto", stage:"Seed", chain:"L3 Arbitrum / Tempo", backers:["Polychain Capital","Archetype","Sreeram Kannan (angel)"], backerTier:1, raise:"$8.3M", hasToken:false, narrativeFit:10, teamScore:9, tractionScore:5, status:"Watchlist", airdropPotential:"Medium", pros:["CEO adalah first employee EigenLayer — credibility tertinggi","Polychain + Archetype co-lead = institutional conviction kuat","AI agent trust layer = prerequisite sebelum agentic economy terjadi"], cons:["Baru emerge dari stealth, belum ada product public","Raise $8.3M mungkin kurang untuk semua yang mereka plan"], actions:[{task:"Follow @nava_xyz di X + join waitlist",priority:"High"},{task:"Monitor kapan Python/TS SDK public",priority:"Medium"}], notes:"Team ex-EigenLayer build trust layer untuk AI agents. Narrative perfect, tapi masih very early.", lastResearched: new Date().toISOString() },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
const scoreColor = v => +v >= 8 ? "#34D399" : +v >= 6 ? "#FBBF24" : "#F87171";
const timeAgo = iso => {
  const m = Math.floor((Date.now() - new Date(iso)) / 60000);
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m/60)}h ago`;
  return `${Math.floor(m/1440)}d ago`;
};

const STATUS_COLOR = { "Deep Dive":"#38BDF8", "Monitoring":"#A78BFA", "Watchlist":"#FBBF24", "Pass":"#F87171" };
const AIRDROP_COLOR = { High:"#34D399", Medium:"#FBBF24", Low:"#A78BFA", None:"#4B5563" };
const PRI_COLOR = { High:"#F87171", Medium:"#FBBF24", Low:"#34D399" };

// ── Components ────────────────────────────────────────────────────────────────
function ScoreBar({ value }) {
  const c = scoreColor(value);
  return (
    <div style={{ display:"flex", alignItems:"center", gap:6 }}>
      <div style={{ flex:1, height:3, background:"rgba(255,255,255,.08)", borderRadius:9 }}>
        <div style={{ width:`${(value/10)*100}%`, height:"100%", background:c, borderRadius:9, transition:"width .4s" }}/>
      </div>
      <span style={{ fontSize:11, color:c, fontWeight:700, minWidth:18, textAlign:"right", fontFamily:"monospace" }}>{value}</span>
    </div>
  );
}

function Tag({ children, color = "#9CA3AF", bg, border }) {
  return (
    <span style={{ display:"inline-flex", alignItems:"center", padding:"2px 8px", borderRadius:4, background: bg || `${color}18`, color, border:`1px solid ${border || `${color}35`}`, fontSize:10, fontWeight:700, letterSpacing:".05em", textTransform:"uppercase", whiteSpace:"nowrap", fontFamily:"monospace" }}>
      {children}
    </span>
  );
}

// ── Project Card ──────────────────────────────────────────────────────────────
function ProjectCard({ p, selected, onClick }) {
  const overall = calcOverall(p);
  const pts = calcPoints(p);
  const rec = isRekomen(p);
  return (
    <div onClick={onClick} style={{ padding:"14px 16px", borderRadius:8, background: selected ? "rgba(56,189,248,.07)" : "rgba(255,255,255,.025)", border:`1px solid ${selected ? "rgba(56,189,248,.3)" : rec ? "rgba(52,211,153,.2)" : "rgba(255,255,255,.06)"}`, cursor:"pointer", marginBottom:6, position:"relative", overflow:"hidden", transition:"all .15s" }}>
      {rec && <div style={{ position:"absolute", top:0, left:0, right:0, height:2, background:"linear-gradient(90deg,#34D399,#38BDF8)" }}/>}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:5, flexWrap:"wrap" }}>
            <span style={{ fontSize:14, fontWeight:700, color:"#F9FAFB", fontFamily:"'Space Grotesk', sans-serif", letterSpacing:"-.01em" }}>{p.name}</span>
            {rec && <Tag color="#34D399">✓ REKOMEN</Tag>}
          </div>
          <div style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
            {p.sector && <Tag color="#A78BFA">{p.sector}</Tag>}
            {p.chain  && <Tag color="#38BDF8">{p.chain}</Tag>}
            {p.stage  && <Tag>{p.stage}</Tag>}
          </div>
        </div>
        <div style={{ textAlign:"right", flexShrink:0, marginLeft:12 }}>
          <div style={{ fontSize:22, fontWeight:700, color:scoreColor(overall), fontFamily:"monospace", lineHeight:1 }}>{overall}</div>
          <div style={{ fontSize:9, color:"#374151", fontFamily:"monospace", marginTop:2 }}>{pts}/10 pts</div>
          <div style={{ marginTop:4 }}>
            <Tag color={STATUS_COLOR[p.status] || "#9CA3AF"}>{p.status}</Tag>
          </div>
        </div>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:6, marginBottom:8 }}>
        {[["NAR",p.narrativeFit],["TEAM",p.teamScore],["TRAC",p.tractionScore]].map(([l,v]) => (
          <div key={l}>
            <div style={{ fontSize:8, color:"#374151", marginBottom:2, fontFamily:"monospace", letterSpacing:".08em" }}>{l}</div>
            <ScoreBar value={v}/>
          </div>
        ))}
      </div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div style={{ display:"flex", gap:10 }}>
          <span style={{ fontSize:9, color: p.hasToken ? "#34D399" : "#FBBF24", fontFamily:"monospace" }}>{p.hasToken ? "● TOKEN" : "○ NO TOKEN"}</span>
          <span style={{ fontSize:9, color:AIRDROP_COLOR[p.airdropPotential], fontFamily:"monospace", fontWeight:700 }}>◆ {p.airdropPotential}</span>
        </div>
        {p.lastResearched && <span style={{ fontSize:9, color:"#1F2937", fontFamily:"monospace" }}>{timeAgo(p.lastResearched)}</span>}
      </div>
    </div>
  );
}

// ── Detail Panel ──────────────────────────────────────────────────────────────
function DetailPanel({ p, onUpdate, onDelete, onClose, onReresearch }) {
  const [tab, setTab] = useState("overview");
  const set = (k, v) => onUpdate({ ...p, [k]: v });
  const overall = calcOverall(p);
  const pts = calcPoints(p);
  const rec = isRekomen(p);

  const inp = { background:"rgba(255,255,255,.04)", border:"1px solid rgba(255,255,255,.09)", borderRadius:4, color:"#D1D5DB", fontSize:11, padding:"5px 8px", outline:"none", fontFamily:"monospace", width:"100%", boxSizing:"border-box" };
  const lbl = { fontSize:8, color:"#374151", letterSpacing:".09em", marginBottom:3, display:"block", fontFamily:"monospace", textTransform:"uppercase" };
  const TABS = ["overview","scores","pros & cons","actions","rekomen"];

  const checks = [
    { label:"Overall ≥ 7.5",          pass: overall >= 7.5,                            val: overall },
    { label:"Team ≥ 7",               pass: p.teamScore >= 7,                          val: p.teamScore },
    { label:"Backer Tier 1 atau 2",   pass: p.backerTier <= 2,                         val: `Tier ${p.backerTier}` },
    { label:"Raise ≥ $10M",           pass: parseFloat((p.raise||"0").replace(/[$M+]/g,""))>=10, val: p.raise||"—" },
    { label:"Token belum ada",        pass: !p.hasToken,                               val: p.hasToken?"Ada":"Belum" },
    { label:"Airdrop High/Medium",    pass: ["High","Medium"].includes(p.airdropPotential), val: p.airdropPotential },
  ];

  return (
    <div style={{ height:"100%", minHeight:0, display:"flex", flexDirection:"column", background:"#060A12", borderLeft:"1px solid rgba(255,255,255,.055)", overflow:"hidden" }}>
      {/* Header */}
      <div style={{ padding:"14px 18px", borderBottom:"1px solid rgba(255,255,255,.055)", flexShrink:0 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:4, flexWrap:"wrap" }}>
              <span style={{ fontSize:18, fontWeight:700, color:"#F9FAFB", fontFamily:"'Space Grotesk', sans-serif" }}>{p.name}</span>
              {rec && <Tag color="#34D399">✓ REKOMEN</Tag>}
            </div>
            <div style={{ fontSize:10, color:"#374151", fontFamily:"monospace" }}>
              {[p.raise, p.stage].filter(Boolean).join(" · ")}
              {p.lastResearched && <span style={{ marginLeft:8, color:"#1F2937" }}>{timeAgo(p.lastResearched)}</span>}
            </div>
          </div>
          <div style={{ display:"flex", gap:5, flexShrink:0 }}>
            <button onClick={onReresearch} style={{ padding:"5px 10px", background:"rgba(56,189,248,.1)", border:"1px solid rgba(56,189,248,.22)", color:"#38BDF8", borderRadius:5, cursor:"pointer", fontSize:9, fontWeight:700, fontFamily:"monospace" }}>↻ RE-RESEARCH</button>
            <button onClick={() => { if(window.confirm(`Delete "${p.name}"?`)) onDelete(p.id); }} style={{ width:27, height:27, borderRadius:5, border:"1px solid rgba(248,113,113,.17)", background:"rgba(248,113,113,.06)", color:"#F87171", cursor:"pointer", fontSize:11, display:"flex", alignItems:"center", justifyContent:"center" }}>✕</button>
            <button onClick={onClose} style={{ width:27, height:27, borderRadius:5, border:"1px solid rgba(255,255,255,.07)", background:"rgba(255,255,255,.03)", color:"#4B5563", cursor:"pointer", fontSize:13, display:"flex", alignItems:"center", justifyContent:"center" }}>←</button>
          </div>
        </div>
        {/* Score grid */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:5, padding:"10px", background:"rgba(255,255,255,.02)", borderRadius:6, border:"1px solid rgba(255,255,255,.04)" }}>
          {[["OVERALL", overall, true], ["NAR", "narrativeFit"], ["TEAM", "teamScore"], ["TRAC", "tractionScore"]].map(([l, k, big]) => {
            const val = big ? k : p[k];
            return (
              <div key={l} style={{ textAlign:"center" }}>
                <div style={{ fontSize: big ? 22 : 16, fontWeight:700, color:scoreColor(val), fontFamily:"monospace", lineHeight:1 }}>{val}</div>
                {!big && <input type="range" min={1} max={10} value={p[k]} onChange={e => set(k, Number(e.target.value))} style={{ width:"100%", accentColor:"#38BDF8", margin:"3px 0" }}/>}
                <div style={{ fontSize:7, color:"#374151", letterSpacing:".09em", fontFamily:"monospace" }}>{l}</div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop:8, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <span style={{ fontSize:10, fontFamily:"monospace", color: pts >= 7 ? "#34D399" : pts >= 5 ? "#FBBF24" : "#F87171", fontWeight:700 }}>{pts}/10 pts · {rec ? "REKOMEN ✓" : "BELUM REKOMEN"}</span>
          <div style={{ display:"flex", gap:6 }}>
            <span style={{ fontSize:9, color: p.hasToken ? "#34D399" : "#FBBF24", fontFamily:"monospace" }}>{p.hasToken ? "● TOKEN" : "○ NO TOKEN"}</span>
            <span style={{ fontSize:9, color:AIRDROP_COLOR[p.airdropPotential], fontFamily:"monospace", fontWeight:700 }}>◆ {p.airdropPotential}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display:"flex", padding:"0 18px", borderBottom:"1px solid rgba(255,255,255,.04)", flexShrink:0, overflowX:"auto" }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)} style={{ padding:"8px 10px", background:"transparent", border:"none", borderBottom:`2px solid ${tab === t ? "#38BDF8" : "transparent"}`, color: tab === t ? "#38BDF8" : "#374151", fontSize:9, fontWeight:700, textTransform:"uppercase", letterSpacing:".07em", cursor:"pointer", fontFamily:"monospace", transition:"all .15s", whiteSpace:"nowrap" }}>{t}</button>
        ))}
      </div>

      <div style={{ flex:1, overflowY:"auto", padding:"14px 18px" }}>
        {tab === "overview" && (
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
            <div><label style={lbl}>Sector</label><select value={p.sector||""} onChange={e=>set("sector",e.target.value)} style={{...inp,cursor:"pointer"}}><option value="">—</option>{SECTORS.map(s=><option key={s}>{s}</option>)}</select></div>
            <div><label style={lbl}>Stage</label><select value={p.stage||""} onChange={e=>set("stage",e.target.value)} style={{...inp,cursor:"pointer"}}><option value="">—</option>{STAGES.map(s=><option key={s}>{s}</option>)}</select></div>
            <div><label style={lbl}>Chain</label><input style={inp} value={p.chain||""} onChange={e=>set("chain",e.target.value)} placeholder="e.g. Ethereum"/></div>
            <div><label style={lbl}>Raise</label><input style={inp} value={p.raise||""} onChange={e=>set("raise",e.target.value)} placeholder="e.g. $10M"/></div>
            <div><label style={lbl}>Status</label><select value={p.status} onChange={e=>set("status",e.target.value)} style={{...inp,cursor:"pointer"}}>{STATUSES.map(s=><option key={s}>{s}</option>)}</select></div>
            <div><label style={lbl}>Airdrop/Campaign</label><select value={p.airdropPotential} onChange={e=>set("airdropPotential",e.target.value)} style={{...inp,cursor:"pointer"}}>{AIRDROPS.map(a=><option key={a}>{a}</option>)}</select></div>
            <div style={{ gridColumn:"1/-1" }}><label style={lbl}>Backers</label><input style={inp} value={(p.backers||[]).join(", ")} onChange={e=>set("backers",e.target.value.split(",").map(s=>s.trim()).filter(Boolean))} placeholder="Paradigm, a16z..."/></div>
            <div style={{ gridColumn:"1/-1", display:"flex", alignItems:"center", gap:14 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <label style={{...lbl,marginBottom:0}}>Backer Tier</label>
                <select value={p.backerTier||2} onChange={e=>set("backerTier",Number(e.target.value))} style={{...inp,width:"auto",cursor:"pointer"}}>
                  <option value={1}>Tier 1 (Paradigm, a16z...)</option>
                  <option value={2}>Tier 2 (Pantera, Galaxy...)</option>
                  <option value={3}>Tier 3 (others)</option>
                </select>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <label style={{...lbl,marginBottom:0}}>Token Live</label>
                <div onClick={()=>set("hasToken",!p.hasToken)} style={{ width:32, height:17, borderRadius:99, background: p.hasToken?"rgba(52,211,153,.35)":"rgba(255,255,255,.09)", border:`1px solid ${p.hasToken?"rgba(52,211,153,.5)":"rgba(255,255,255,.13)"}`, position:"relative", cursor:"pointer", transition:"all .2s", flexShrink:0 }}>
                  <div style={{ position:"absolute", top:2, left: p.hasToken?16:2, width:11, height:11, borderRadius:"50%", background: p.hasToken?"#34D399":"#4B5563", transition:"left .2s" }}/>
                </div>
              </div>
            </div>
            <div style={{ gridColumn:"1/-1" }}><label style={lbl}>Notes</label><textarea value={p.notes||""} onChange={e=>set("notes",e.target.value)} style={{...inp,minHeight:80,resize:"vertical",lineHeight:1.7}}/></div>
          </div>
        )}

        {tab === "scores" && (
          <div style={{ display:"grid", gap:16 }}>
            {[["Narrative Fit","narrativeFit","Seberapa hot narrative project ini sekarang di market?"],["Team Score","teamScore","Seberapa credible dan proven tim-nya?"],["Traction Score","tractionScore","Seberapa kuat product-market fit dan growth-nya?"]].map(([label,key,desc]) => (
              <div key={key} style={{ padding:"12px", background:"rgba(255,255,255,.02)", borderRadius:6, border:"1px solid rgba(255,255,255,.05)" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4 }}>
                  <span style={{ fontSize:11, fontWeight:700, color:"#D1D5DB", fontFamily:"monospace" }}>{label}</span>
                  <span style={{ fontSize:18, fontWeight:700, color:scoreColor(p[key]), fontFamily:"monospace" }}>{p[key]}</span>
                </div>
                <input type="range" min={1} max={10} value={p[key]} onChange={e=>set(key,Number(e.target.value))} style={{ width:"100%", accentColor:scoreColor(p[key]), marginBottom:6 }}/>
                <div style={{ fontSize:9, color:"#374151", fontFamily:"monospace" }}>{desc}</div>
                <div style={{ display:"flex", gap:4, marginTop:8, flexWrap:"wrap" }}>
                  {[["1-3","Weak/Unknown","#F87171"],["4-6","Average","#FBBF24"],["7-8","Strong","#34D399"],["9-10","Exceptional","#38BDF8"]].map(([range,lbl2,c]) => (
                    <span key={range} style={{ fontSize:8, color:c, fontFamily:"monospace", background:`${c}12`, padding:"2px 6px", borderRadius:3 }}>{range} {lbl2}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "pros & cons" && (
          <div style={{ display:"grid", gap:14 }}>
            {[["pros","↑ BULL CASE","#34D399","rgba(52,211,153,.04)"],["cons","↓ BEAR CASE","#F87171","rgba(248,113,113,.04)"]].map(([key,heading,color,bg]) => (
              <div key={key}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                  <span style={{ fontSize:8, color, letterSpacing:".1em", fontFamily:"monospace" }}>{heading}</span>
                  <button onClick={()=>{ const t=prompt(key==="pros"?"Bull point:":"Risk point:"); if(t) set(key,[...(p[key]||[]),t]); }} style={{ padding:"3px 8px", background:`${color}12`, border:`1px solid ${color}28`, color, borderRadius:4, cursor:"pointer", fontSize:9, fontWeight:700, fontFamily:"monospace" }}>+ ADD</button>
                </div>
                {(p[key]||[]).length===0 && <p style={{ fontSize:10, color:"#374151", fontFamily:"monospace" }}>// empty — re-research atau add manual</p>}
                {(p[key]||[]).map((item,i) => (
                  <div key={i} style={{ display:"flex", gap:9, padding:"9px 11px", background:bg, border:`1px solid ${color}18`, borderRadius:5, marginBottom:5, alignItems:"flex-start" }}>
                    <span style={{ color, flexShrink:0 }}>{key==="pros"?"+":"−"}</span>
                    <span style={{ fontSize:11, color:"#D1D5DB", lineHeight:1.65, flex:1 }}>{item}</span>
                    <button onClick={()=>set(key,(p[key]||[]).filter((_,j)=>j!==i))} style={{ background:"transparent", border:"none", color:"#374151", cursor:"pointer", fontSize:13 }}>×</button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {tab === "actions" && (
          <div>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:10 }}>
              <span style={{ fontSize:8, color:"#374151", fontFamily:"monospace" }}>{(p.actions||[]).length} TASKS</span>
              <button onClick={()=>{ const t=prompt("Action item:"); if(t) onUpdate({...p,actions:[...(p.actions||[]),{task:t,priority:"Medium"}]}); }} style={{ padding:"4px 10px", background:"rgba(56,189,248,.07)", border:"1px solid rgba(56,189,248,.17)", color:"#38BDF8", borderRadius:4, cursor:"pointer", fontSize:9, fontWeight:700, fontFamily:"monospace" }}>+ ADD</button>
            </div>
            {(p.actions||[]).length===0 && <p style={{ fontSize:10, color:"#374151", fontFamily:"monospace" }}>// no tasks — re-research atau add manual</p>}
            {(p.actions||[]).map((a,i) => (
              <div key={i} style={{ display:"flex", alignItems:"flex-start", gap:9, padding:"9px 11px", background:"rgba(255,255,255,.017)", border:"1px solid rgba(255,255,255,.05)", borderRadius:5, marginBottom:5 }}>
                <span style={{ flex:1, fontSize:11, color:"#D1D5DB", lineHeight:1.55 }}>{a.task}</span>
                <Tag color={PRI_COLOR[a.priority]}>{a.priority}</Tag>
                <button onClick={()=>onUpdate({...p,actions:(p.actions||[]).filter((_,j)=>j!==i)})} style={{ background:"transparent", border:"none", color:"#374151", cursor:"pointer", fontSize:13 }}>×</button>
              </div>
            ))}
          </div>
        )}

        {tab === "rekomen" && (
          <div>
            <p style={{ fontSize:9, color:"#374151", fontFamily:"monospace", marginBottom:12, lineHeight:1.8 }}>// {pts}/10 poin · threshold rekomen = 7 poin</p>
            <div style={{ display:"grid", gap:5, marginBottom:14 }}>
              {checks.map((c,i) => (
                <div key={i} style={{ display:"flex", alignItems:"center", gap:10, padding:"9px 12px", background: c.pass?"rgba(52,211,153,.05)":"rgba(248,113,113,.05)", border:`1px solid ${c.pass?"rgba(52,211,153,.12)":"rgba(248,113,113,.12)"}`, borderRadius:5 }}>
                  <div style={{ width:18, height:18, borderRadius:"50%", background: c.pass?"rgba(52,211,153,.18)":"rgba(248,113,113,.18)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                    <span style={{ fontSize:9, color: c.pass?"#34D399":"#F87171", fontWeight:700 }}>{c.pass?"✓":"✗"}</span>
                  </div>
                  <span style={{ flex:1, fontSize:11, color: c.pass?"#D1FAE5":"#FEE2E2" }}>{c.label}</span>
                  <span style={{ fontSize:10, color: c.pass?"#34D399":"#F87171", fontFamily:"monospace", fontWeight:700 }}>{c.val}</span>
                </div>
              ))}
            </div>
            <div style={{ padding:"14px", background: rec?"rgba(52,211,153,.06)":"rgba(248,113,113,.06)", border:`1px solid ${rec?"rgba(52,211,153,.17)":"rgba(248,113,113,.17)"}`, borderRadius:7, textAlign:"center" }}>
              <div style={{ fontSize:16, marginBottom:6 }}>{rec?"✅":"⚠️"}</div>
              <div style={{ fontSize:13, fontWeight:700, color: rec?"#34D399":"#F87171", fontFamily:"'Space Grotesk', sans-serif", marginBottom:8 }}>{rec?"LAYAK DIREKOMENDASIKAN":"BELUM LAYAK"}</div>
              <div style={{ fontSize:10, color:"#6B7280", lineHeight:1.7 }}>{rec?"Semua kriteria pass. Bisa confident rekomendasiin.":"Monitor dulu. Tunggu catalyst atau improve scores."}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Research Panel ────────────────────────────────────────────────────────────
function ResearchPanel({ name, onImport, onClose }) {
  const [status, setStatus] = useState("loading");
  const [result, setResult] = useState(null);
  const [error, setError]   = useState("");
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    timerRef.current = setInterval(() => setElapsed(s => s+1), 1000);
    fetch("/api/research", {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ projectName: name }),
    })
    .then(r => r.json())
    .then(data => {
      clearInterval(timerRef.current);
      if (data.error) { setError(data.error); setStatus("error"); }
      else { setResult(data); setStatus("done"); }
    })
    .catch(e => { clearInterval(timerRef.current); setError(e.message); setStatus("error"); });
    return () => clearInterval(timerRef.current);
  }, [name]);

  return (
    <div style={{ height:"100%", minHeight:0, display:"flex", flexDirection:"column", background:"#060A12", borderLeft:"1px solid rgba(255,255,255,.055)", overflow:"hidden" }}>
      <div style={{ padding:"14px 18px", borderBottom:"1px solid rgba(255,255,255,.055)", flexShrink:0 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <div style={{ fontSize:16, fontWeight:700, color:"#F9FAFB", fontFamily:"'Space Grotesk', sans-serif", marginBottom:4 }}>{name}</div>
            {status==="loading" && <div style={{ display:"flex", alignItems:"center", gap:8 }}><div style={{ display:"flex", gap:3 }}>{[0,1,2].map(k=><div key={k} style={{ width:4, height:4, borderRadius:"50%", background:"#38BDF8", animation:`dot 1.1s ${k*.2}s infinite` }}/>)}</div><span style={{ fontSize:10, color:"#38BDF8", fontFamily:"monospace" }}>Analyzing... {elapsed}s</span></div>}
            {status==="done" && <span style={{ fontSize:10, color:"#34D399", fontFamily:"monospace" }}>✓ Done · {elapsed}s</span>}
            {status==="error" && <span style={{ fontSize:10, color:"#F87171", fontFamily:"monospace" }}>✗ Error</span>}
          </div>
          <div style={{ display:"flex", gap:6 }}>
            {status==="done" && result && <button onClick={()=>onImport(result)} style={{ padding:"7px 14px", background:"rgba(52,211,153,.14)", border:"1px solid rgba(52,211,153,.3)", color:"#34D399", borderRadius:6, cursor:"pointer", fontSize:11, fontWeight:700, fontFamily:"monospace" }}>+ IMPORT</button>}
            <button onClick={onClose} style={{ width:28, height:28, borderRadius:5, border:"1px solid rgba(255,255,255,.07)", background:"rgba(255,255,255,.03)", color:"#4B5563", cursor:"pointer", fontSize:13 }}>←</button>
          </div>
        </div>
        {status==="loading" && <div style={{ marginTop:10, height:2, background:"rgba(255,255,255,.07)", borderRadius:9 }}><div style={{ height:"100%", background:"linear-gradient(90deg,#38BDF8,#818CF8)", width:`${Math.min((elapsed/20)*100,90)}%`, transition:"width 1s linear", borderRadius:9 }}/></div>}
      </div>

      {status==="done" && result && (
        <div style={{ flex:1, overflowY:"auto", padding:"14px 18px" }}>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:6, marginBottom:12 }}>
            {[["OVERALL",calcOverall(result),true],["NAR",result.narrativeFit],["TEAM",result.teamScore],["TRAC",result.tractionScore]].map(([l,v,big])=>(
              <div key={l} style={{ textAlign:"center", padding:"8px", background:"rgba(255,255,255,.03)", borderRadius:5 }}>
                <div style={{ fontSize: big?20:15, fontWeight:700, color:scoreColor(v), fontFamily:"monospace", lineHeight:1 }}>{v}</div>
                <div style={{ fontSize:7, color:"#374151", marginTop:2, letterSpacing:".09em", fontFamily:"monospace" }}>{l}</div>
              </div>
            ))}
          </div>
          <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:12 }}>
            {result.sector && <Tag color="#A78BFA">{result.sector}</Tag>}
            {result.stage  && <Tag>{result.stage}</Tag>}
            {result.chain  && <Tag color="#38BDF8">{result.chain}</Tag>}
            <span style={{ fontSize:9, color:result.hasToken?"#34D399":"#FBBF24", fontFamily:"monospace" }}>{result.hasToken?"● TOKEN":"○ NO TOKEN"}</span>
            <span style={{ fontSize:9, color:AIRDROP_COLOR[result.airdropPotential], fontFamily:"monospace", fontWeight:700 }}>◆ {result.airdropPotential}</span>
            {isRekomen(result) && <Tag color="#34D399">✓ REKOMEN ({calcPoints(result)} pts)</Tag>}
          </div>
          {result.backers?.length > 0 && <div style={{ marginBottom:12 }}><div style={{ fontSize:8, color:"#374151", fontFamily:"monospace", marginBottom:5, letterSpacing:".08em" }}>BACKERS · TIER {result.backerTier}</div><div style={{ display:"flex", gap:4, flexWrap:"wrap" }}>{result.backers.map((b,i)=><Tag key={i}>{b}</Tag>)}</div></div>}
          {result.pros?.length > 0 && <div style={{ marginBottom:10 }}><div style={{ fontSize:8, color:"#34D399", fontFamily:"monospace", marginBottom:5, letterSpacing:".08em" }}>↑ BULL CASE</div>{result.pros.map((p,i)=><div key={i} style={{ fontSize:11, color:"#D1FAE5", padding:"6px 10px", background:"rgba(52,211,153,.04)", border:"1px solid rgba(52,211,153,.1)", borderRadius:4, marginBottom:4, lineHeight:1.65 }}>+ {p}</div>)}</div>}
          {result.cons?.length > 0 && <div style={{ marginBottom:10 }}><div style={{ fontSize:8, color:"#F87171", fontFamily:"monospace", marginBottom:5, letterSpacing:".08em" }}>↓ BEAR CASE</div>{result.cons.map((c,i)=><div key={i} style={{ fontSize:11, color:"#FEE2E2", padding:"6px 10px", background:"rgba(248,113,113,.04)", border:"1px solid rgba(248,113,113,.1)", borderRadius:4, marginBottom:4, lineHeight:1.65 }}>− {c}</div>)}</div>}
          {result.actions?.length > 0 && <div style={{ marginBottom:10 }}><div style={{ fontSize:8, color:"#38BDF8", fontFamily:"monospace", marginBottom:5, letterSpacing:".08em" }}>⚡ ACTIONS</div>{result.actions.map((a,i)=><div key={i} style={{ fontSize:11, color:"#D1D5DB", padding:"6px 10px", background:"rgba(255,255,255,.02)", border:"1px solid rgba(255,255,255,.05)", borderRadius:4, marginBottom:4, display:"flex", justifyContent:"space-between", gap:8 }}><span>{a.task}</span><Tag color={PRI_COLOR[a.priority]}>{a.priority}</Tag></div>)}</div>}
          {result.notes && <div style={{ fontSize:11, color:"#9CA3AF", padding:"10px", background:"rgba(255,255,255,.017)", borderRadius:5, lineHeight:1.75, fontStyle:"italic" }}>{result.notes}</div>}
        </div>
      )}

      {status==="error" && <div style={{ flex:1, padding:"14px 18px" }}><div style={{ fontSize:12, color:"#F87171", fontFamily:"monospace", lineHeight:1.7 }}>✗ {error || "Research gagal. Coba lagi."}</div><button onClick={onClose} style={{ marginTop:12, padding:"7px 14px", background:"rgba(248,113,113,.08)", border:"1px solid rgba(248,113,113,.2)", color:"#F87171", borderRadius:5, cursor:"pointer", fontSize:10, fontWeight:700, fontFamily:"monospace" }}>← BACK</button></div>}
    </div>
  );
}

// ── Root App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [projects, setProjects] = useState(null);
  const [view, setView]         = useState(null);
  const [input, setInput]       = useState("");
  const [search, setSearch]     = useState("");
  const [secF, setSecF]         = useState("All");
  const [stF, setStF]           = useState("All");
  const [recOnly, setRecOnly]   = useState(false);
  const [toast, setToast]       = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    setProjects(saved ? JSON.parse(saved) : SEED);
  }, []);

  useEffect(() => {
    if (projects) localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  }, [projects]);

  const note = (msg, type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null), 3000); };

  const upd = useCallback(u => {
    setProjects(ps => ps.map(p => p.id === u.id ? u : p));
    setView({ type:"detail", project:u });
  }, []);

  const del = useCallback(id => {
    setProjects(ps => ps.filter(p => p.id !== id));
    setView(null); note("Deleted");
  }, []);

  const importProject = useCallback(parsed => {
    setProjects(ps => {
      const ex = ps.find(p => p.name.toLowerCase() === parsed.name.toLowerCase());
      if (ex) {
        const u = {...ex,...parsed,id:ex.id};
        setView({type:"detail",project:u});
        note(`"${parsed.name}" updated ✓`);
        return ps.map(p => p.id===ex.id ? u : p);
      }
      setView({type:"detail",project:parsed});
      note(`"${parsed.name}" ditambahkan ✓`);
      return [...ps, parsed];
    });
  }, []);

  const handleResearch = () => {
    if (!input.trim()) return;
    setView({type:"research", name:input.trim()});
    setInput("");
  };

  const quickAdd = () => {
    if (!input.trim()) return;
    const p = blank(input.trim());
    setProjects(ps => [...ps, p]);
    setView({type:"detail", project:p});
    setInput("");
  };

  if (!projects) return (
    <div style={{ height:"100vh", background:"#080B12", display:"flex", alignItems:"center", justifyContent:"center", color:"#38BDF8", fontFamily:"monospace", fontSize:11 }}>
      LOADING...
    </div>
  );

  const filtered = projects.filter(p => {
    if (secF !== "All" && p.sector !== secF) return false;
    if (stF  !== "All" && p.status !== stF)  return false;
    if (recOnly && !isRekomen(p))             return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const S = {
    total : projects.length,
    rec   : projects.filter(p=>isRekomen(p)).length,
    noTok : projects.filter(p=>!p.hasToken).length,
    hiAir : projects.filter(p=>p.airdropPotential==="High").length,
  };

  const panelOpen = view !== null;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;700&display=swap');
        * { margin:0; padding:0; box-sizing:border-box; }
        html,body { height:100%; background:#080B12; color:#D1D5DB; font-family:'IBM Plex Mono',monospace; }
        ::-webkit-scrollbar { width:3px; } ::-webkit-scrollbar-track { background:transparent; } ::-webkit-scrollbar-thumb { background:rgba(255,255,255,.07); border-radius:99px; }
        select option { background:#0D1117; color:#D1D5DB; }
        @keyframes dot { 0%,100%{opacity:.15;transform:scale(.8)} 50%{opacity:1;transform:scale(1)} }
        input[type=range] { height:3px; }
      `}</style>

      <div style={{ height:"100vh", display:"flex", flexDirection:"column", overflow:"hidden" }}>
        {/* Topbar */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"10px 20px", borderBottom:"1px solid rgba(255,255,255,.055)", flexShrink:0, background:"rgba(0,0,0,.3)" }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <span style={{ fontSize:14, fontWeight:700, color:"#F9FAFB", fontFamily:"'Space Grotesk',sans-serif", letterSpacing:"-.02em" }}>◈ RESEARCH DASHBOARD</span>
            <span style={{ fontSize:8, color:"#1F2937", fontFamily:"monospace", letterSpacing:".1em" }}>WEB3 ALPHA</span>
          </div>
          <div style={{ display:"flex", gap:16 }}>
            {[["PROJECTS",S.total,"#38BDF8"],["REKOMEN",S.rec,"#34D399"],["NO TOKEN",S.noTok,"#FBBF24"],["HIGH AIRDROP",S.hiAir,"#A78BFA"]].map(([l,v,c])=>(
              <div key={l} style={{ textAlign:"center" }}>
                <div style={{ fontSize:14, fontWeight:700, color:c, fontFamily:"monospace", lineHeight:1 }}>{v}</div>
                <div style={{ fontSize:7, color:"#1F2937", letterSpacing:".08em" }}>{l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Search bar */}
        <div style={{ padding:"10px 20px", borderBottom:"1px solid rgba(255,255,255,.055)", background:"rgba(0,0,0,.2)", display:"flex", gap:7, alignItems:"center" }}>
          <span style={{ fontSize:12, color:"#374151", fontFamily:"monospace", flexShrink:0 }}>$</span>
          <input ref={inputRef} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleResearch()}
            placeholder="ketik nama project + Enter untuk research AI  —  e.g. Monad, EigenLayer, Ritual"
            style={{ flex:1, background:"transparent", border:"none", color:"#F9FAFB", fontSize:13, outline:"none", fontFamily:"monospace" }}/>
          <button onClick={handleResearch} disabled={!input.trim()} style={{ padding:"7px 16px", background:input.trim()?"rgba(56,189,248,.14)":"rgba(56,189,248,.04)", border:`1px solid ${input.trim()?"rgba(56,189,248,.3)":"rgba(56,189,248,.08)"}`, color:input.trim()?"#38BDF8":"#1E3A4A", borderRadius:5, cursor:input.trim()?"pointer":"not-allowed", fontSize:11, fontWeight:700, fontFamily:"monospace", whiteSpace:"nowrap", transition:"all .2s" }}>
            RESEARCH AI →
          </button>
          <button onClick={quickAdd} disabled={!input.trim()} title="Tambah manual" style={{ padding:"7px 12px", background:"rgba(255,255,255,.04)", border:"1px solid rgba(255,255,255,.09)", color:input.trim()?"#9CA3AF":"#2D3748", borderRadius:5, cursor:input.trim()?"pointer":"not-allowed", fontSize:11, fontWeight:700, fontFamily:"monospace", whiteSpace:"nowrap", transition:"all .2s" }}>
            + QUICK ADD
          </button>
        </div>

        {/* Body */}
        <div style={{ flex:1, display:"grid", gridTemplateColumns: panelOpen?"1fr 480px":"1fr", minHeight:0, overflow:"hidden" }}>
          {/* List */}
          <div style={{ display:"flex", flexDirection:"column", minHeight:0, overflow:"hidden" }}>
            {/* Filters */}
            <div style={{ padding:"8px 14px", borderBottom:"1px solid rgba(255,255,255,.04)", display:"flex", gap:5, flexWrap:"wrap", flexShrink:0, alignItems:"center" }}>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="/ cari project..." style={{ flex:1, minWidth:80, background:"rgba(255,255,255,.03)", border:"1px solid rgba(255,255,255,.07)", borderRadius:4, color:"#D1D5DB", fontSize:10, padding:"5px 9px", outline:"none", fontFamily:"monospace" }}/>
              <select value={secF} onChange={e=>setSecF(e.target.value)} style={{ background:"rgba(255,255,255,.03)", border:"1px solid rgba(255,255,255,.07)", borderRadius:4, color:"#9CA3AF", fontSize:9, padding:"5px 7px", outline:"none", cursor:"pointer", fontFamily:"monospace" }}>
                <option value="All">ALL SECTORS</option>{SECTORS.map(s=><option key={s}>{s}</option>)}
              </select>
              <select value={stF} onChange={e=>setStF(e.target.value)} style={{ background:"rgba(255,255,255,.03)", border:"1px solid rgba(255,255,255,.07)", borderRadius:4, color:"#9CA3AF", fontSize:9, padding:"5px 7px", outline:"none", cursor:"pointer", fontFamily:"monospace" }}>
                <option value="All">ALL STATUS</option>{STATUSES.map(s=><option key={s}>{s.toUpperCase()}</option>)}
              </select>
              <button onClick={()=>setRecOnly(!recOnly)} style={{ padding:"5px 9px", background: recOnly?"rgba(52,211,153,.1)":"rgba(255,255,255,.03)", border:`1px solid ${recOnly?"rgba(52,211,153,.22)":"rgba(255,255,255,.07)"}`, color: recOnly?"#34D399":"#4B5563", borderRadius:4, cursor:"pointer", fontSize:9, fontWeight:700, fontFamily:"monospace", whiteSpace:"nowrap" }}>★ REKOMEN</button>
              <span style={{ fontSize:7, color:"#1F2937", fontFamily:"monospace" }}>{filtered.length} PROJECTS</span>
            </div>

            <div style={{ flex:1, overflowY:"auto", padding:"6px 14px 14px" }}>
              {filtered.length === 0
                ? <div style={{ textAlign:"center", padding:"70px 20px", color:"#1F2937" }}>
                    <div style={{ fontSize:28, marginBottom:10, opacity:.2 }}>◈</div>
                    <div style={{ fontSize:9, fontFamily:"monospace" }}>// no projects</div>
                    <div style={{ fontSize:8, marginTop:5, opacity:.5 }}>ketik nama project di atas + Enter</div>
                  </div>
                : filtered.map(proj => (
                    <ProjectCard key={proj.id} p={proj} selected={view?.project?.id===proj.id}
                      onClick={() => setView(v => v?.project?.id===proj.id ? null : {type:"detail",project:proj})}/>
                  ))
              }
            </div>
          </div>

          {/* Right panel */}
          {view?.type==="research" && <ResearchPanel key={view.name} name={view.name} onImport={importProject} onClose={()=>setView(null)}/>}
          {view?.type==="detail"   && <DetailPanel p={view.project} onUpdate={upd} onDelete={del} onClose={()=>setView(null)} onReresearch={()=>setView({type:"research",name:view.project.name})}/>}
        </div>
      </div>

      {toast && (
        <div style={{ position:"fixed", bottom:20, right:20, zIndex:1000, padding:"11px 16px", borderRadius:7, background: toast.type==="ok"?"rgba(52,211,153,.1)":"rgba(248,113,113,.1)", border:`1px solid ${toast.type==="ok"?"rgba(52,211,153,.25)":"rgba(248,113,113,.25)"}`, color: toast.type==="ok"?"#34D399":"#F87171", fontSize:11, fontFamily:"monospace", fontWeight:600 }}>
          {toast.type==="ok"?"✓":"✗"} {toast.msg}
        </div>
      )}
    </>
  );
}
