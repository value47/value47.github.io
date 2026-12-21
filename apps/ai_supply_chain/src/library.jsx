// The page's OpenUI component library: Material 3 styled components that turn data/chain.json into information.
// The page itself is written in OpenUI Lang (page.openui.js) and rendered by @openuidev/react-lang's Renderer.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod/v4";
import { createLibrary, defineComponent } from "@openuidev/react-lang";
import * as echarts from "echarts/core";
import { PieChart, BarChart, CandlestickChart, ScatterChart, LineChart } from "echarts/charts";
import { TooltipComponent, GridComponent, DataZoomComponent, MarkLineComponent, LegendComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import data from "../data/chain.json";
import explain from "../data/explain.json";
import owners from "../data/owners.json";
import doesBase from "../data/does.json";
import extra from "../data/extra.json";
import fall from "../data/fall2026.json";
import ev from "../data/events2026.json";

echarts.use([LineChart, MarkLineComponent, LegendComponent, PieChart, BarChart, CandlestickChart, ScatterChart, TooltipComponent, GridComponent, DataZoomComponent, CanvasRenderer]);

const STAGE_COLOUR = { materials: "#8d6e63", equipment: "#5c6bc0", fabs: "#00897b", systems: "#3949ab",
  cloud: "#00838f", labs: "#8e24aa", energy: "#ef6c00" };
const PALETTE = ["#006a6a", "#4b607c", "#9a4058", "#7a5900", "#3f6837", "#6750a4", "#b3261e", "#00639b"];
const OTHER = "#9aa5a4";
const stageName = (id) => (data.stages.find((s) => s.id === id) || {}).name || id;
const fmtUsd = (bn) => (bn >= 1 ? `$${bn.toLocaleString("en-US", { maximumFractionDigits: 1 })}bn` : `$${Math.round(bn * 1000)}m`);
const DATE = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

function useChart(option) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const chart = echarts.init(el, null, { renderer: "canvas" });
    const text = cssVar("--md-sys-color-on-surface");
    chart.setOption({ textStyle: { fontFamily: cssVar("--font"), color: text }, ...option(text) });
    const ro = new ResizeObserver(() => chart.resize()); ro.observe(el);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const re = () => chart.setOption({ textStyle: { color: cssVar("--md-sys-color-on-surface") }, ...option(cssVar("--md-sys-color-on-surface")) });
    mq.addEventListener("change", re);
    return () => { ro.disconnect(); mq.removeEventListener("change", re); chart.dispose(); };
  }, []);
  return ref;
}

// ---------- leaf components ----------
const Kpis = defineComponent({
  name: "Kpis", description: "The headline numbers of the chain, from the data file", props: z.object({}),
  component: () => (
    <div className="kpis">{data.kpis.map((k) => (
      <div className="kpi" key={k.label}><div className="l">{k.label}</div><div className="v">{k.value}</div><div className="n">{k.note}</div></div>
    ))}</div>
  ),
});

const Callout = defineComponent({
  name: "Callout", description: "One finding in a tinted box",
  props: z.object({ tone: z.enum(["info", "warn"]), title: z.string(), text: z.string() }),
  component: ({ props }) => (
    <div className={`callout ${props.tone === "warn" ? "warn" : ""}`} role="note">
      <span className="icon" aria-hidden="true">{props.tone === "warn" ? "!" : "i"}</span>
      <div><b>{props.title}</b>{props.text}</div>
    </div>
  ),
});

const Bullets = defineComponent({
  name: "Bullets", description: "A short list of sentences", props: z.object({ items: z.array(z.string()) }),
  component: ({ props }) => <ul className="plain">{props.items.map((t, i) => <li key={i}>{t}</li>)}</ul>,
});

const ChainMap = defineComponent({
  name: "ChainMap", description: "The value chain as linked stage cards; energy feeds data centres", props: z.object({}),
  component: () => {
    const main = data.stages.filter((s) => s.id !== "energy");
    const energy = data.stages.find((s) => s.id === "energy");
    const count = (id) => data.nodes.filter((n) => n.stage === id).length;
    return (
      <nav aria-label="Stages of the chain" id="map">
        <div className="chain">
          {main.map((s, i) => (
            <a className="stage" href={`#stage-${s.id}`} key={s.id} style={{ "--c": STAGE_COLOUR[s.id] }}>
              <span className="n">Stage {i + 1}{count(s.id) ? ` · ${count(s.id)} nodes` : ""}</span>
              <span className="t">{s.name}</span><span className="s">{s.line}</span><span className="k">{s.size}</span>
            </a>
          ))}
        </div>
        <div className="energy-row">
          <a className="stage" href="#stage-energy" style={{ "--c": STAGE_COLOUR.energy }}>
            <span className="t">{energy.name}</span><span className="s">{energy.line}</span>
            <span className="k">{energy.size} · feeds stage 5</span>
          </a>
        </div>
      </nav>
    );
  },
});

function useHashStage() {
  const read = () => (location.hash.match(/^#stage-([a-z]+)/) || [])[1] || null;
  const [st, setSt] = useState(read);
  useEffect(() => { const f = () => setSt(read()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  return st;
}

const CHOKE_TEXT = "A link only one or a few suppliers can provide. If one of them stops, the whole chain slows down, and there is no quick way around it.";
function ChokeTip() {
  return (
    <span className="badge tip" tabIndex={0} aria-label={`Choke point: ${CHOKE_TEXT}`}>
      Choke point<span className="tiptext" role="tooltip">{CHOKE_TEXT}</span>
    </span>
  );
}

const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const EXTRA = extra.companies;
const does = { ...doesBase, ...extra.does };
const ALIAS = { ...owners.alias, ...Object.fromEntries(Object.entries(EXTRA).map(([k, v]) => [k, v.research])) };
const BY_SLUG = Object.fromEntries([...Object.keys(explain), ...Object.keys(EXTRA)].map((k) => [slug(k), k]));
// the stage a table company belongs to (watch table; gap and labs tables by hand)
const STAGE_OF = { ...Object.fromEntries(data.labs.map((l) => [l[0], "labs"])),
  Vertiv: "systems", InnoLight: "systems", "Oklo, NuScale": "energy",
  ...Object.fromEntries(data.watch.map((w) => [w[0], w[3]])) };
const coHref = (name) => (BY_SLUG[slug(name)] ? `#stage-${STAGE_OF[name] || "labs"}/co-${slug(name)}` : null);

function OwnerBlock({ name, multi }) {
  const o = owners.companies[name];
  const rows = [["Head office", o.hq_country], ["Main plants", o.main_plants], ["Listed", o.listed], ["Largest owners", o.owners],
    ["Chief executive", o.ceo], ["Chair", o.chair]];
  const weak = (t) => /not (found|verified)|unverified|latest found|general knowledge|wikipedia/i.test(t || "");
  return (
    <div className="owner">
      {multi && <h4>{name}</h4>}
      <p className="control">{o.control}</p>
      <dl>{rows.map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd className={weak(v) ? "weak" : ""}>{v}</dd></React.Fragment>)}</dl>
      {o.sources.length > 0 && <details className="more"><summary>{o.sources.length} sources</summary>
        <ol className="src">{o.sources.map((s, i) => <li key={i}>{s.url ? <a href={s.url} rel="noopener">{s.title}</a> : s.title}{s.date ? ` (${s.date})` : ""}</li>)}</ol>
      </details>}
    </div>
  );
}

// ---------- the standard company view: same chart and same five measures for every company ----------
let FIN = null;
const loadFin = () => (FIN ||= fetch("weekly/financials.json").then((r) => r.json()));
let WIDX = null;
const loadIdx = () => (WIDX ||= fetch("weekly/index.json").then((r) => r.json()));
const UP = "#2e7d32", DOWN = "#c62828";

function WeeklyChart({ sym }) {
  const ref = useRef(null);
  const [state, setState] = useState("loading");
  const [showEv, setShowEv] = useState(() => { try { return localStorage.getItem("v47-events") !== "off"; } catch { return true; } });
  const toggleEv = (on) => { setShowEv(on); try { localStorage.setItem("v47-events", on ? "on" : "off"); } catch {} };
  useEffect(() => {
    let chart, ro, gone = false;
    fetch(`weekly/${sym}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => {
      if (gone || !ref.current) return;
      setState("ok");
      const text = cssVar("--md-sys-color-on-surface"), grid = cssVar("--md-sys-color-outline-variant");
      chart = echarts.init(ref.current);
      const k = d.t.map((_, i) => [d.o[i], d.c[i], d.l[i], d.h[i]]);
      const tops = d.piv.filter((p) => p[1] === -1).map((p) => [p[0], p[2], p[3]]);
      const bots = d.piv.filter((p) => p[1] === 1).map((p) => [p[0], p[2], p[3]]);
      const tcol = (v) => (v > 0 ? UP : v < 0 ? DOWN : grid);
      chart.setOption({
        animation: false, textStyle: { color: text, fontFamily: cssVar("--font") },
        tooltip: { trigger: "axis", confine: true, extraCssText: "max-width: 280px; white-space: normal;", axisPointer: { type: "cross", label: { precision: 2 } },
          formatter: (ps) => { const i = ps[0].dataIndex; return `Week of ${d.t[i]}<br>Open ${d.o[i]} · Close ${d.c[i]}<br>High ${d.h[i]} · Low ${d.l[i]}<br>Weekly trend ${d.trend[i] > 0 ? "+" : ""}${d.trend[i]}`; } },
        grid: [{ left: 56, right: 8, top: 22, bottom: "22%" }, { left: 56, right: 8, top: "86%", height: "9%" }],
        xAxis: [{ type: "category", data: d.t, axisTick: { show: false },
          axisLabel: { color: text, formatter: (v) => v.slice(0, 4), interval: (i) => i > 0 && d.t[i].slice(0, 4) !== d.t[i - 1].slice(0, 4) } },
          { type: "category", data: d.t, gridIndex: 1, show: false }],
        yAxis: [{ type: "log", min: (v) => v.min * 0.85, max: (v) => v.max * 1.15, axisLabel: { color: text, formatter: (v) => { const a = Number(v.toPrecision(2)); return a >= 1e6 ? a / 1e6 + "M" : a >= 1e3 ? a / 1e3 + "k" : a; } }, splitLine: { lineStyle: { color: grid } } },
          { gridIndex: 1, min: 0, max: 1, show: false }],
        dataZoom: [{ type: "inside", xAxisIndex: [0, 1] }],
        series: [
          { type: "candlestick", data: k, itemStyle: { color: UP, color0: DOWN, borderColor: UP, borderColor0: DOWN },
            markLine: { symbol: "none", silent: false, lineStyle: { color: cssVar("--md-sys-color-outline"), type: "dashed", width: 1 },
              label: { show: false }, emphasis: { label: { show: true, formatter: (m) => m.name, color: text, fontSize: 11, position: "insideEndTop" } },
              tooltip: { trigger: "item", confine: true, formatter: (m) => { const e = ev.events[+m.name - 1]; return `${e.n}. ${e.date}<br><b>${e.title}</b><br>${e.text}`; } },
              data: !showEv ? [] : ev.events.map((e) => { const w = d.t.filter((x) => x <= e.date).pop(); return w && { xAxis: w, name: String(e.n) }; }).filter(Boolean) } },
          { type: "scatter", name: "Top", data: tops, symbol: "triangle", symbolRotate: 180, symbolSize: 9, symbolOffset: [0, -10], itemStyle: { color: DOWN } },
          { type: "scatter", name: "Bottom", data: bots, symbol: "triangle", symbolSize: 9, symbolOffset: [0, 10], itemStyle: { color: UP } },
          { type: "bar", xAxisIndex: 1, yAxisIndex: 1, barWidth: "100%", data: d.trend.map((v) => ({ value: 1, itemStyle: { color: tcol(v), opacity: v === 0 ? 0.35 : 0.35 + 0.65 * Math.abs(v) / 3 } })) },
        ],
      });
      ro = new ResizeObserver(() => chart.resize()); ro.observe(ref.current);
    }).catch(() => !gone && setState("missing"));
    return () => { gone = true; ro && ro.disconnect(); chart && chart.dispose(); };
  }, [sym, showEv]);
  return (
    <div className="std-chart">
      <div className="std-label">Weekly candles, 5 years, log scale <span className="meta">· ▼ top ▲ bottom = our confirmed weekly pivots · strip = weekly trend (green up, red down)</span></div>
      {state === "missing" ? <p className="na">Price history not available.</p> :
        <>{state === "loading" && <p className="meta">Loading chart…</p>}<div ref={ref} className="kline" role="img" aria-label={`Weekly price chart of ${sym} over five years`} />
        <p className="evlinks"><label className="evtoggle"><input type="checkbox" checked={showEv} onChange={(e) => toggleEv(e.target.checked)} /> Show events</label>
          {showEv && <><a href="#fall2026">Dashed lines, 2026 events:</a>{ev.events.map((e) => <a className="evnum" key={e.n} href={`#fall2026-e${e.n}`} title={`${e.date}: ${e.title}`}>{e.n}</a>)}</>}</p></>}
    </div>
  );
}

let QTR = null;
const loadQtr = () => (QTR ||= fetch("weekly/quarterly.json").then((r) => r.json()));
function QuarterlyChart({ sym }) {
  const ref = useRef(null);
  const [q, setQ] = useState(undefined);
  useEffect(() => { loadQtr().then((j) => setQ(j.companies[sym] || null)).catch(() => setQ(null)); }, [sym]);
  useEffect(() => {
    if (!q || !ref.current) return;
    const text = cssVar("--md-sys-color-on-surface"), grid = cssVar("--md-sys-color-outline-variant");
    const chart = echarts.init(ref.current);
    const rows = q.q, scale = Math.max(...rows.map((r) => Math.abs(r[1] || 0))) >= 1e9 ? [1e9, "bn"] : [1e6, "m"];
    const m = (i) => rows.map((r) => (r[i] != null && r[1] ? +((100 * r[i]) / r[1]).toFixed(1) : null));
    const yoy = rows.map((r, i) => (i >= 4 && rows[i - 4][1] ? (r[1] / rows[i - 4][1] - 1) * 100 : null));
    chart.setOption({
      animation: false, textStyle: { color: text, fontFamily: cssVar("--font") }, color: ["#00696d", "#c77700", "#5c6bc0"],
      legend: { top: 0, textStyle: { color: text } },
      tooltip: { trigger: "axis", confine: true, formatter: (ps) => { const i = ps[0].dataIndex, r = rows[i];
        return `Quarter to ${r[0]}<br>Revenue ${(r[1] / scale[0]).toFixed(2)} ${scale[1]} ${q.currency || ""}`
          + (yoy[i] != null ? ` (${yoy[i] >= 0 ? "+" : "−"}${Math.abs(yoy[i]).toFixed(1)}% on a year before)` : "")
          + ps.filter((p) => p.seriesIndex > 0 && p.value != null).map((p) => `<br>${p.seriesName} ${p.value}%`).join(""); } },
      grid: { left: 48, right: 44, top: 36, bottom: 28 },
      xAxis: { type: "category", data: rows.map((r) => r[0].slice(0, 7)), axisLabel: { color: text } },
      yAxis: [{ type: "value", name: `${scale[1]} ${q.currency || ""}`, nameTextStyle: { color: text }, axisLabel: { color: text }, splitLine: { lineStyle: { color: grid } } },
        { type: "value", name: "%", nameTextStyle: { color: text }, axisLabel: { color: text }, splitLine: { show: false } }],
      series: [
        { name: "Revenue", type: "bar", data: rows.map((r) => +(r[1] / scale[0]).toFixed(2)) },
        { name: "Operating margin", type: "line", yAxisIndex: 1, data: m(2), connectNulls: true },
        { name: "Net margin", type: "line", yAxisIndex: 1, data: m(3), connectNulls: true },
      ],
    });
    const ro = new ResizeObserver(() => chart.resize()); ro.observe(ref.current);
    return () => { ro.disconnect(); chart.dispose(); };
  }, [q]);
  return (
    <div className="std-chart">
      <div className="std-label">Quarterly results <span className="meta">· revenue (bars), operating and net margin (lines){q ? ` · last ${q.q.length} quarters reported` : ""}</span></div>
      {q === undefined ? <p className="meta">Loading…</p> : q === null ? <p className="na">Quarterly results not available.</p> :
        <div ref={ref} className="qchart" role="img" aria-label={`Quarterly revenue and margins of ${sym}`} />}
    </div>);
}

const MEASURES = [
  ["revenue_growth", "Revenue growth", "Last fiscal year against the year before.", (v) => `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(1)}%`],
  ["operating_margin", "Operating margin", "Share of each sale left after running costs (last 12 months).", (v) => `${(v * 100).toFixed(1)}%`],
  ["fcf_margin", "Free-cash-flow margin", "Cash left after investment, per sale (last 12 months).", (v) => `${(v * 100).toFixed(1)}%`],
  ["roe", "Return on equity", "Profit per unit of shareholders' money (last 12 months).", (v) => `${(v * 100).toFixed(1)}%`],
  ["net_debt_ebitda", "Net debt / EBITDA", "Years of operating profit to repay net debt; below 0 means more cash than debt.", (v) => (v < 0 ? "net cash" : `${v.toFixed(1)}×`)],
];

function Measures({ sym }) {
  const [f, setF] = useState(undefined);
  useEffect(() => { loadFin().then((j) => setF(j.companies[sym] || null)).catch(() => setF(null)); }, [sym]);
  return (
    <div className="std-measures">
      <div className="std-label">Five measures <span className="meta">· value created and financial health{f && f.ttm_to ? ` · 12 months to ${f.ttm_to}` : ""}</span></div>
      <div className="tiles">{MEASURES.map(([k, label, hint, fmt]) => {
        const v = f ? f[k] : null;
        return (
          <div className="tile" key={k}>
            <span className="tl">{label}</span>
            <span className={`tv ${v == null ? "na" : ""}`}>{f === undefined ? "…" : v == null ? "not available" : fmt(v)}</span>
            <span className="th">{hint}</span>
          </div>);
      })}</div>
      <p className="meta">Source: Yahoo Finance fundamentals from company filings, as of 21 Dec 2026. Ratios, so the currency does not matter.</p>
    </div>
  );
}

function StandardView({ research, multi }) {
  const [sym, setSym] = useState(undefined);
  useEffect(() => { loadIdx().then((j) => setSym(j[research] || null)).catch(() => setSym(null)); }, [research]);
  return (
    <section className="std">
      {multi && <h3 className="std-name">{research}</h3>}
      {does[research] && <><div className="std-label">What it does</div><p className="does">{does[research]}</p></>}
      {sym === undefined ? <p className="meta">Loading…</p> : sym === null ? <p className="na">Not listed on a stock exchange: no price chart or market financials.</p> : <>
        <WeeklyChart sym={sym} />
        <QuarterlyChart sym={sym} />
        <Measures sym={sym} />
      </>}
      {owners.companies[research] && <><div className="std-label">Who owns and runs it</div><OwnerBlock name={research} multi={false} /></>}
    </section>
  );
}

function CompanyPanel() {
  const read = () => { const m = location.hash.match(/co-([a-z0-9-]+)$/); return m ? BY_SLUG[m[1]] : null; };
  const [name, setName] = useState(read);
  const ref = useRef(null);
  useEffect(() => { const f = () => setName(read()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useEffect(() => { if (name && ref.current) ref.current.focus(); }, [name]);
  if (!name) return null;
  const ex = EXTRA[name];
  const [country, what, why] = explain[name] || [ex.country, null, ex.why];
  const st = (location.hash.match(/^#stage-([a-z]+)/) || [])[1];
  const back = st ? `#stage-${st}` : "#map";
  const places = data.nodes.flatMap((n) => n.shares.filter((h) => h[0] === name).map((h) => ({ n, pct: h[3], tk: h[1] })));
  const tickers = [...new Set([...places.map((p) => p.tk), ex && ex.ticker].filter((t) => t && t !== "private" && t !== "state"))];
  const srcs = [...new Set(places.flatMap((p) => p.n.src || []))];
  const close = (e) => { if (e.key === "Escape") location.hash = back; };
  return (
    <div className="scrim" onClick={(e) => { if (e.target === e.currentTarget) location.hash = back; }}>
      <aside className="sheet" role="dialog" aria-modal="true" aria-labelledby="co-h" tabIndex={-1} ref={ref} onKeyDown={close}>
        <nav className="crumbs" aria-label="Where you are">
          <a href="#map">Chain</a> › {st && <><a href={back}>{stageName(st)}</a> › </>}<span aria-current="page">{name}</span>
        </nav>
        <h2 id="co-h">{name}</h2>
        <p className="meta">{country}{tickers.length ? ` · listed as ${tickers.join(", ")}` : " · not listed on its own"}</p>
        {ALIAS[name] && <>
          {ALIAS[name].map((r) => <StandardView key={r} research={r} multi={ALIAS[name].length > 1} />)}
          {ALIAS[name].some((r) => owners.companies[r]) ? <p className="meta">Owners and leaders researched 21 Dec 2026 from filings, company pages and press. Grey text: weakly sourced or not found.</p>
            : <p className="meta">Owners and leaders not yet researched for this company.</p>}
        </>}
        {what && <><h3>What it is</h3><p>{what}</p></>}
        {why && <><h3>Why it matters</h3><p>{why}</p></>}
        {places.length > 0 && <><h3>Where it sits in the chain</h3>
        <ul className="plain">{places.map((p) => (
          <li key={p.n.name}><a href={`#stage-${p.n.stage}`}>{stageName(p.n.stage)}</a> › {p.n.name}: <b>{p.pct}%</b> share by {p.n.basis}, {p.n.year}</li>))}</ul>
        <h3>Source of the share figure</h3>
        {srcs.length ? <ol className="src">{srcs.map((i) => <li key={i}><a href={data.sources[i][1]} rel="noopener">{data.sources[i][0]}</a></li>)}</ol>
          : <p className="meta">Share from our research notes of December 2026, which cite industry estimates; no single public study found.</p>}</>}
        <a className="chip" href={back}>Back</a>
      </aside>
    </div>
  );
}

function NodeCard({ n }) {
  let ci = 0;
  const parts = n.shares.map(([name, tk, cc, pct]) => {
    const other = /^(Others|Rest of|Foreign)/.test(name);
    return { name, tk, cc, pct, colour: other ? OTHER : PALETTE[ci++ % PALETTE.length] };
  });
  const lead = parts[0];
  const label = parts.map((p) => `${p.name} ${p.pct}%`).join(", ");
  return (
    <div className="card outlined node">
      <div className="node-head">
        <h3>{n.name}</h3>{n.choke && <ChokeTip />}
      </div>
      <div className="size">{n.size != null ? `Market ${fmtUsd(n.size)} · ${n.year}` : `Market size not found · ${n.year}`}</div>
      <div className="bar" role="img" aria-label={`${n.name}: ${label}`}>
        {parts.map((p) => <span key={p.name} title={`${p.name}: ${p.pct}%`} style={{ width: `${p.pct}%`, background: p.colour }} />)}
      </div>
      <div className="leader"><b>{explain[lead.name] ? <a href={`#stage-${n.stage}/co-${slug(lead.name)}`}>{lead.name}</a> : lead.name}</b> {lead.pct}%{lead.cc ? ` · ${lead.cc}` : ""}</div>
      <details className="more">
        <summary>All holders and notes</summary>
        <ul className="legend">
          {parts.map((p) => (
            <li key={p.name}><i style={{ background: p.colour }} />{explain[p.name] ? <a href={`#stage-${n.stage}/co-${slug(p.name)}`}>{p.name}</a> : p.name} <b>{p.pct}%</b>
              {p.cc && <span className="cc">{p.cc}{p.tk && p.tk !== "private" && p.tk !== "state" ? ` · ${p.tk}` : ""}</span>}</li>
          ))}
        </ul>
        <p className="note">Share by {n.basis}. {n.note}{n.size != null && n.shares.length > 1 ? ` Largest holder about ${fmtUsd((n.size * lead.pct) / 100)} (share × market).` : ""}</p>
      </details>
    </div>
  );
}

const StageExplorer = defineComponent({
  name: "StageExplorer", description: "Shows the nodes of the stage picked on the chain map; a hint when none is picked", props: z.object({}),
  component: () => {
    const st = useHashStage();
    const ref = useRef(null);
    useEffect(() => { if (st && ref.current) ref.current.scrollIntoView({ block: "start" }); }, [st]);
    const stage = data.stages.find((s) => s.id === st);
    const nodes = data.nodes.filter((n) => n.stage === st);
    return (
      <div ref={ref} id="explorer" style={{ scrollMarginTop: 120 }} aria-live="polite">
        <CompanyPanel />
        {!stage ? <p className="hint">Pick a stage above to see who holds each part of it.</p> : (
          <div className="explorer" style={{ "--c": STAGE_COLOUR[stage.id] }}>
            <div className="explorer-head">
              <h2>{stage.name}</h2>
              <a className="chip" href="#map">Back to the chain</a>
            </div>
            <p className="intro">{stage.line} {stage.size}.</p>
            {nodes.length ? <div className="grid nodes">{nodes.map((n) => <NodeCard n={n} key={n.name} />)}</div>
              : stage.id === "labs" ? <LabCards /> : <p className="hint">Node shares for this stage are in the tables below.</p>}
          </div>
        )}
      </div>
    );
  },
});

const DollarSplit = defineComponent({
  name: "DollarSplit", description: "Donut of where one AI data-centre dollar goes", props: z.object({}),
  component: () => {
    const d = data.dollar;
    const ref = useChart((text) => ({
      tooltip: { trigger: "item", valueFormatter: (v) => `${v}%` },
      series: [{ type: "pie", radius: ["45%", "72%"], itemStyle: { borderColor: cssVar("--md-sys-color-surface"), borderWidth: 2 },
        label: { color: text, formatter: "{b}\n{c}%" },
        data: d.parts.map(([name, v], i) => ({ name, value: v, itemStyle: { color: [STAGE_COLOUR.systems, STAGE_COLOUR.energy, STAGE_COLOUR.cloud, OTHER][i] } })) }],
    }));
    return (
      <div className="card">
        <h3>{d.title}</h3>
        <div ref={ref} className="chart" role="img" aria-label={d.parts.map(([n, v]) => `${n} ${v}%`).join(", ")} />
        <p className="meta">{d.source}. Other estimates put chips and memory at 55–65% of the total.</p>
      </div>
    );
  },
});

const NodeSizes = defineComponent({
  name: "NodeSizes", description: "Bar chart of the market size of every node whose size was found", props: z.object({}),
  component: () => {
    const rows = data.nodes.filter((n) => n.size != null).sort((a, b) => a.size - b.size);
    const ref = useChart((text) => ({
      grid: { left: 8, right: 56, top: 8, bottom: 8, containLabel: true },
      tooltip: { trigger: "item", formatter: (p) => `${rows[p.dataIndex].name}<br>${fmtUsd(p.value)} · ${rows[p.dataIndex].year}` },
      xAxis: { type: "log", axisLabel: { color: text, formatter: (v) => fmtUsd(v) }, splitLine: { lineStyle: { color: cssVar("--md-sys-color-outline-variant") } } },
      yAxis: { type: "category", data: rows.map((r) => r.name), axisLabel: { color: text, width: 150, overflow: "truncate" } },
      series: [{ type: "bar", data: rows.map((r) => ({ value: r.size, itemStyle: { color: STAGE_COLOUR[r.stage], borderRadius: [0, 6, 6, 0] } })),
        label: { show: true, position: "right", color: text, formatter: (p) => fmtUsd(p.value) } }],
    }));
    return (
      <div className="card">
        <h3>Market size of each node (log scale)</h3>
        <div ref={ref} className="chart" style={{ height: 40 + rows.length * 30 }} role="img"
          aria-label={rows.map((r) => `${r.name} ${fmtUsd(r.size)} ${r.year}`).join(", ")} />
        <p className="meta">Years differ by node; cloud is one quarter, capex is 2026 plans. Colour shows the stage.</p>
      </div>
    );
  },
});

function SortTable({ columns, rows, caption }) {
  const [sort, setSort] = useState(null);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const [i, dir] = sort;
    return [...rows].sort((a, b) => String(a[i].sort ?? a[i].text).localeCompare(String(b[i].sort ?? b[i].text), "en", { numeric: true }) * dir);
  }, [rows, sort]);
  return (
    <div className="tablewrap">
      <table>
        <caption className="meta" style={{ textAlign: "left", padding: "8px 12px" }}>{caption}</caption>
        <thead><tr>{columns.map((c, i) => (
          <th key={c} aria-sort={sort && sort[0] === i ? (sort[1] > 0 ? "ascending" : "descending") : "none"}>
            <button onClick={() => setSort(sort && sort[0] === i ? [i, -sort[1]] : [i, 1])}>{c}<span aria-hidden="true">{sort && sort[0] === i ? (sort[1] > 0 ? "▲" : "▼") : "↕"}</span></button>
          </th>))}</tr></thead>
        <tbody>{sorted.map((r, ri) => <tr key={ri}>{r.map((cell, ci) => <td key={ci} data-label={columns[ci]}>{cell.node ?? cell.text}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
const cellName = (name, tk, cc) => ({ text: name, node: <>{coHref(name) ? <a href={coHref(name)}>{name}</a> : name}<span className="tk">{[tk, cc].filter(Boolean).join(" · ")}</span></> });

const WatchTable = defineComponent({
  name: "WatchTable", description: "Sortable list of companies with rising AI exposure, filterable by stage", props: z.object({}),
  component: () => {
    const [stage, setStage] = useState("all");
    const stages = ["all", ...data.stages.map((s) => s.id).filter((id) => data.watch.some((w) => w[3] === id))];
    const rows = data.watch.filter((w) => stage === "all" || w[3] === stage).map(([name, tk, cc, st, why, risk, val]) => [
      cellName(name, tk, cc), { text: stageName(st) }, { text: why }, { text: risk }, { text: val }]);
    return (
      <>
        <div className="seg" role="group" aria-label="Filter by stage">
          {stages.map((s) => <button key={s} aria-pressed={stage === s} onClick={() => setStage(s)}>{s === "all" ? "All" : stageName(s).split(",")[0]}</button>)}
        </div>
        <SortTable columns={["Company", "Stage", "Why its AI exposure is rising", "Main risk", "Valuation found"]} rows={rows}
          caption={`${rows.length} companies. Facts and reasons from the research, not advice. Valuations carry the date found.`} />
      </>
    );
  },
});

const GapTable = defineComponent({
  name: "GapTable", description: "Companies whose results rose while their share price fell", props: z.object({}),
  component: () => (
    <SortTable columns={["Company", "Latest results", "Share price", "Note"]}
      rows={data.gap.map(([n, tk, res, px, note]) => [cellName(n, tk), { text: res }, { text: px }, { text: note }])}
      caption="Results from the latest reported quarter; price moves as reported in Nov–Dec 2026." />
  ),
});

function LabCards() {
  return (
    <div className="grid nodes">{data.labs.map(([n, rev, val, note]) => (
      <div className="card outlined node" key={n}>
        <div className="node-head"><h3><a href={coHref(n)}>{n}</a></h3></div>
        <div className="size">Revenue about {fmtUsd(rev)} a year · private</div>
        <div className="leader">Valuation <b>{val}</b></div>
        <details className="more">
          <summary>Notes and company sheet</summary>
          <p className="note">{note}</p>
          <p className="note">{does[(EXTRA[n] || {}).research ? EXTRA[n].research[0] : n]} <a href={coHref(n)}>Open the company sheet</a></p>
        </details>
      </div>))}
      <p className="meta" style={{ gridColumn: "1 / -1" }}>Private companies; figures from company releases and press reports.</p>
    </div>);
}
function LabsTableBody() { return (
    <SortTable columns={["Company", "Revenue run-rate", "Latest valuation", "Note"]}
      rows={data.labs.map(([n, rev, val, note]) => [cellName(n), { text: fmtUsd(rev) + " a year", sort: String(rev).padStart(8, "0") }, { text: val }, { text: note }])}
      caption="Private companies; figures from company releases and press reports." />
  ); }

const RiskList = defineComponent({
  name: "RiskList", description: "The cross-chain risks as cards", props: z.object({}),
  component: () => <div className="grid">{data.risks.map(([t, d]) => <div className="card outlined" key={t}><h3>{t}</h3><p style={{ margin: 0 }}>{d}</p></div>)}</div>,
});

const Sources = defineComponent({
  name: "Sources", description: "Numbered list of the main sources", props: z.object({}),
  component: () => <ol className="src">{data.sources.map(([t, u]) => <li key={u}><a href={u} rel="noopener">{t}</a></li>)}</ol>,
});


// ---------- why prices fell in 2026 ----------
const pct = (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v * 100).toFixed(1)}%`;
const LINECOL = ["#00696d", "#5c6bc0", "#c77700", "#7b5800"];
const FallChart = defineComponent({
  name: "FallChart", description: "Chips, the S&P 500, energy stocks and oil in 2026 (1 Jan = 100), with the numbered events", props: z.object({}),
  component: () => {
    const ref = useRef(null);
    useEffect(() => {
      const text = cssVar("--md-sys-color-on-surface"), grid = cssVar("--md-sys-color-outline-variant");
      const chart = echarts.init(ref.current);
      const names = Object.keys(fall.lines);
      chart.setOption({
        animation: false, textStyle: { color: text, fontFamily: cssVar("--font") }, color: LINECOL,
        legend: { top: 0, textStyle: { color: text } }, tooltip: { trigger: "axis", confine: true },
        grid: { left: 40, right: 16, top: 48, bottom: 28 },
        xAxis: { type: "time", axisLabel: { color: text } },
        yAxis: { type: "value", scale: true, axisLabel: { color: text }, splitLine: { lineStyle: { color: grid } } },
        series: names.map((n, i) => ({ name: n, type: "line", showSymbol: false, data: fall.lines[n],
          markLine: i ? undefined : { symbol: "none", silent: true, lineStyle: { color: cssVar("--md-sys-color-outline"), type: "dashed", width: 1 },
            label: { formatter: (m) => m.name, color: text, fontSize: 10 }, data: ev.events.map((e) => ({ xAxis: e.date, name: String(e.n) })) } })),
      });
      const ro = new ResizeObserver(() => chart.resize()); ro.observe(ref.current);
      return () => { ro.disconnect(); chart.dispose(); };
    }, []);
    return <div><div ref={ref} className="fallchart" role="img" aria-label="Line chart of chip stocks, the S&P 500, energy stocks and Brent oil in 2026, 1 January = 100" />
      <p className="meta">1 Jan 2026 = 100, weekly. Data to {fall.as_of}. Numbers are the events below.</p></div>;
  },
});
const CHECK = { price: "checked against daily prices", filing: "company filing", news: "news report, not confirmed" };
const EventList = defineComponent({
  name: "EventList", description: "The numbered 2026 events with dates and sources", props: z.object({}),
  component: () => (
    <ol className="events">{ev.events.map((e) => (
      <li key={e.n} id={`fall2026-e${e.n}`}>
        <span className="evn">{e.n}</span>
        <div><div><b>{e.title}</b> <span className="meta">· {e.date}</span></div>
          <div>{e.text}</div>
          <div className="meta">{e.url ? <a href={e.url} rel="noopener" target="_blank">{e.src}</a> : e.src} · {CHECK[e.check]}</div></div>
      </li>))}
    </ol>),
});
const FallTable = defineComponent({
  name: "FallTable", description: "Return per market over the two falls", props: z.object({}),
  component: () => (
    <div className="tablewrap"><table className="tbl">
      <thead><tr><th>Market</th>{fall.windows.map((w) => <th key={w} className="num">{w}</th>)}</tr></thead>
      <tbody>{fall.rows.map(([n, ...v]) => <tr key={n}><td data-label="Market">{n}</td>{v.map((x, i) => <td key={i} data-label={fall.windows[i]} className="num">{pct(x)}</td>)}</tr>)}</tbody>
    </table><p className="meta">Daily closes, 2026. Funds: SOXX-style index (chips), QQQ, SPY, RSP, sector funds XLE, XLF, XLV, XLP, XLU; TLT; GLD.</p></div>),
});
const LEAVES = [FallChart, EventList, FallTable, Kpis, Callout, Bullets, ChainMap, StageExplorer, DollarSplit, NodeSizes, WatchTable, GapTable, RiskList, Sources];
const leafUnion = z.union(LEAVES.map((c) => c.ref));

function Fold({ id, title, intro, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const f = () => {
      const h = location.hash.slice(1);
      if (h === id || h.startsWith(id + "-")) {
        ref.current.open = true;
        requestAnimationFrame(() => (document.getElementById(h) || ref.current).scrollIntoView({ block: "start" }));
      }
    };
    f(); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f);
  }, [id]);
  return (
    <details className="sec fold" id={id} ref={ref}>
      <summary><h2>{title}</h2><span className="intro">{intro}</span></summary>
      <div style={{ display: "grid", gap: 16, paddingTop: 12 }}>{children}</div>
    </details>);
}
const Section = defineComponent({
  name: "Section", description: "A titled section; folded unless open is true",
  props: z.object({ id: z.string(), title: z.string(), intro: z.string(), open: z.boolean(), children: z.array(leafUnion) }),
  component: ({ props, renderNode }) => props.open ? (
    <section className="sec" id={props.id}>
      {props.title && <h2>{props.title}</h2>}
      {props.intro && <p className="intro">{props.intro}</p>}
      <div style={{ display: "grid", gap: 16 }}>{renderNode(props.children)}</div>
    </section>
  ) : (
    <Fold id={props.id} title={props.title} intro={props.intro}>{renderNode(props.children)}</Fold>
  ),
});

const Page = defineComponent({
  name: "Page", description: "The report page",
  props: z.object({ title: z.string(), lead: z.string(), children: z.array(z.union([Section.ref, ...LEAVES.map((c) => c.ref)])) }),
  component: ({ props, renderNode }) => (
    <>
      <h1 className="display">{props.title}</h1>
      <p className="lead">{props.lead}</p>
      <p className="meta">Research as of {DATE(data.as_of)} · {data.nodes.length} nodes · {data.watch.length} companies on the list</p>
      {renderNode(props.children)}
    </>
  ),
});

export const library = createLibrary({ components: [Page, Section, ...LEAVES], root: "Page" });
export const SECTIONS = data.stages;
export const AS_OF = data.as_of;
