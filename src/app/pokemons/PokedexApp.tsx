"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import Link from "next/link";
import { typeColor } from "@/app/colors";
import { getPokemonList, getPokemonDetail, getTypeIds, spriteUrl } from "@/app/pokemons/services";
import { useTheme, type Theme } from "@/app/pokemons/useTheme";
import {
  TYPE_ORDER, GENS, SORTS, STAT_KEYS, GAP, PRESS, pad4, badgeStyle, typeBits,
} from "@/app/pokemons/_shared";
import type { PokemonRef, PokemonDetail, SortKey, ViewMode } from "@/app/pokemons/types";

export default function PokedexApp({ initial = [] }: { initial?: PokemonRef[] }) {
  const [all, setAll] = useState<PokemonRef[]>(initial);
  const [booting, setBooting] = useState(initial.length === 0);
  const [search, setSearch] = useState("");
  const [activeType, setActiveType] = useState<string | null>(null);
  const [activeGen, setActiveGen] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("number");
  const [view, setView] = useState<ViewMode>("grid");
  const [sortOpen, setSortOpen] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);
  const [dims, setDims] = useState({ cw: 900, ch: 500 });
  const [, force] = useReducer((n) => n + 1, 0);

  const [themeName, T, toggleTheme] = useTheme();

  const detailCache = useRef<Record<number, PokemonDetail>>({});
  const totalCache = useRef<Record<number, number>>({});
  const typeCache = useRef<Record<string, Set<number>>>({});
  const inflight = useRef<Set<string>>(new Set());
  const queue = useRef<number[]>([]);
  const active = useRef(0);
  const rafDetail = useRef(0);
  const rafScroll = useRef(0);
  const scrollElRef = useRef<HTMLDivElement | null>(null);

  /* fallback list fetch if the server didn't provide one */
  useEffect(() => {
    if (initial.length) return;
    getPokemonList().then(setAll).catch(() => {}).finally(() => setBooting(false));
  }, [initial.length]);

  /* close dropdown on Esc */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSortOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const setScrollRef = useCallback((el: HTMLDivElement | null) => {
    scrollElRef.current = el;
    if (!el) return;
    const ro = new ResizeObserver(() => setDims({ cw: el.clientWidth, ch: el.clientHeight }));
    ro.observe(el);
    setDims({ cw: el.clientWidth, ch: el.clientHeight });
  }, []);

  const onScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const top = (e.target as HTMLDivElement).scrollTop;
    if (rafScroll.current) return;
    rafScroll.current = requestAnimationFrame(() => { rafScroll.current = 0; setScrollTop(top); });
  }, []);

  /* Filter/sort/view changes jump back to the top. Reset the scroll container's
     real scrollTop too, not just the virtualization state, or the viewport can
     stay parked past the shortened content and look empty until the next scroll. */
  const resetScroll = useCallback(() => {
    scrollElRef.current?.scrollTo(0, 0);
    setScrollTop(0);
  }, []);

  const scheduleUpdate = useCallback(() => {
    if (rafDetail.current) return;
    rafDetail.current = requestAnimationFrame(() => { rafDetail.current = 0; force(); });
  }, []);

  const pump = useCallback(() => {
    // Detail enrichment is client-only: on the server there is no
    // requestAnimationFrame and the initial HTML renders placeholder cards.
    if (typeof window === "undefined") return;
    while (active.current < 16 && queue.current.length) {
      const id = queue.current.shift()!;
      active.current++;
      getPokemonDetail(id)
        .then((d) => {
          detailCache.current[id] = d;
          totalCache.current[id] = d.stats.reduce((s, x) => s + x.base_stat, 0);
        })
        .catch(() => {})
        .finally(() => { active.current--; inflight.current.delete(String(id)); scheduleUpdate(); pump(); });
    }
  }, [scheduleUpdate]);

  const enqueueDetail = useCallback((id: number) => {
    if (detailCache.current[id] || inflight.current.has(String(id))) return;
    inflight.current.add(String(id));
    queue.current.push(id);
    pump();
  }, [pump]);

  const ensureType = useCallback((t: string) => {
    const key = "type:" + t;
    if (typeCache.current[t] || inflight.current.has(key)) return;
    inflight.current.add(key);
    getTypeIds(t)
      .then((set) => (typeCache.current[t] = set))
      .catch(() => (typeCache.current[t] = new Set()))
      .finally(() => { inflight.current.delete(key); force(); });
  }, []);

  /* filtering + sort (recomputed each render so it reflects cache fills) */
  const filtered = ((): { list: PokemonRef[]; typeLoading: boolean } => {
    let arr = all;
    if (activeGen !== "all") {
      const g = GENS.find((x) => x.key === activeGen);
      if (g && "min" in g) arr = arr.filter((p) => p.id >= g.min && p.id <= g.max);
    }
    if (activeType) {
      const set = typeCache.current[activeType];
      if (!set) return { list: [], typeLoading: true };
      arr = arr.filter((p) => set.has(p.id));
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      arr = arr.filter((p) => p.name.includes(q) || String(p.id) === q);
    }
    const statOf = (id: number, k: string) =>
      detailCache.current[id]?.stats.find((x) => x.stat.name === k)?.base_stat ?? -1;
    if (sortKey === "name") arr = [...arr].sort((a, b) => a.name.localeCompare(b.name));
    else if (sortKey === "number") arr = [...arr].sort((a, b) => a.id - b.id);
    else if (sortKey === "total")
      arr = [...arr].sort((a, b) => (totalCache.current[b.id] ?? -1) - (totalCache.current[a.id] ?? -1));
    else if (STAT_KEYS.has(sortKey))
      arr = [...arr].sort((a, b) => statOf(b.id, sortKey) - statOf(a.id, sortKey));
    return { list: arr, typeLoading: false };
  })();

  useEffect(() => { if (activeType && !typeCache.current[activeType]) ensureType(activeType); }, [activeType, ensureType]);
  useEffect(() => {
    if (STAT_KEYS.has(sortKey) || sortKey === "total")
      filtered.list.slice(0, 600).forEach((it) => enqueueDetail(it.id));
  }, [sortKey, filtered.list, enqueueDetail]);

  /* virtualization window */
  const isList = view === "list";
  const gap = isList ? 12 : GAP;
  const cols = isList ? 1 : Math.max(2, Math.floor((dims.cw - 20 + GAP) / (150 + GAP)));
  const rowH = isList ? 112 : 196;
  const listW = Math.min(760, dims.cw - 20);
  const totalRows = Math.ceil(filtered.list.length / cols);
  const totalHeight = totalRows * rowH + 20;
  const start = Math.max(0, Math.floor((scrollTop - 10) / rowH) - 3);
  const end = Math.min(totalRows - 1, Math.ceil((scrollTop + dims.ch - 10) / rowH) + 3);

  const rows: { r: number; cells: PokemonRef[] }[] = [];
  const visibleIds: number[] = [];
  for (let r = start; r <= end && r >= 0; r++) {
    const cells: PokemonRef[] = [];
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      if (idx >= filtered.list.length) break;
      cells.push(filtered.list[idx]);
      visibleIds.push(filtered.list[idx].id);
    }
    rows.push({ r, cells });
  }

  /* Fetch details for the visible window AFTER commit. Enqueuing during render
     starts async work that can call force() before the component has mounted. */
  const visibleKey = visibleIds.join(",");
  useEffect(() => {
    visibleIds.forEach((id) => enqueueDetail(id));
    // visibleIds is represented by visibleKey; enqueueDetail is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleKey, enqueueDetail]);

  const isDark = themeName === "dark";
  const chip = (on: boolean, c: string): React.CSSProperties => ({
    fontSize: 8, padding: "6px 7px", border: "2px solid #14110f", cursor: "pointer",
    boxShadow: `2px 2px 0 ${T.shadow}`, background: on ? c : T.field, color: on ? "#fff" : T.ink,
    textShadow: on ? "1px 1px 0 rgba(0,0,0,.4)" : "none",
  });

  return (
    <div
      className="flex h-screen items-stretch justify-center p-[clamp(0px,2vw,22px)]"
      style={{
        fontFamily: "var(--font-silk), ui-monospace, Menlo, monospace",
        color: T.ink,
        background: `repeating-linear-gradient(45deg, ${T.pageA} 0 14px, ${T.pageB} 14px 28px)`,
      }}
    >
      <div className="relative flex w-full max-w-[1180px] flex-col overflow-hidden border-[5px] border-[#14110f]"
        style={{ background: T.device, boxShadow: "10px 10px 0 rgba(0,0,0,.45)" }}>

        {/* HEADER */}
        <header className="flex items-center gap-[clamp(10px,2vw,20px)] border-b-[5px] border-[#14110f] px-[clamp(12px,2.2vw,22px)] py-[clamp(10px,1.6vw,16px)]"
          style={{ background: `linear-gradient(${T.headA}, ${T.headB})` }}>
          <div className="h-[clamp(34px,6vw,54px)] w-[clamp(34px,6vw,54px)] flex-none rounded-full border-4 border-[#14110f]"
            style={{ background: "radial-gradient(circle at 34% 30%, #bfe6ff 0 8%, #3a8fe0 30%, #1a4f9c 100%)", boxShadow: "inset 0 0 0 4px #eaf4ff33, 3px 3px 0 #14110f" }} />
          <div className="flex flex-none gap-2">
            {["#e8442f", "#e3c226", "#5ca93b"].map((c, i) => (
              <span key={c} className="h-3 w-3 rounded-full border-2 border-[#14110f]" style={{ background: c, animation: `pdxBlip 1.4s ${i * 0.2}s infinite` }} />
            ))}
          </div>
          <div className="ml-auto flex items-center gap-[clamp(10px,2vw,18px)]">
            <button onClick={toggleTheme} title="Toggle theme"
              className="h-[38px] w-[38px] flex-none cursor-pointer border-[3px] border-[#14110f] bg-[#fbfbf7] text-[15px] text-[#14110f] shadow-[3px_3px_0_#14110f]">
              {isDark ? "☀" : "🌙"}
            </button>
            <div className="text-right leading-none">
              <div className={`${PRESS} text-[clamp(11px,1.9vw,18px)] text-white [text-shadow:2px_2px_0_#14110f]`}>POKÉDEX</div>
              <div className="mt-1.5 text-[clamp(9px,1.3vw,12px)] text-[#ffdada]">
                NATIONAL · <span className="text-white">{filtered.list.length}</span>/{all.length}
              </div>
            </div>
          </div>
        </header>

        {/* SCREEN */}
        <div className="relative m-[clamp(8px,1.6vw,16px)] flex min-h-0 flex-1 flex-col overflow-hidden border-[5px]"
          style={{ borderColor: T.screenBorder, background: T.screenBg }}>
          <div className="h-2 flex-none border-b-2 border-black" style={{ background: "linear-gradient(#2a2a2a, #111)" }} />

          {/* TOOLBAR */}
          <div className="flex flex-none flex-wrap items-center gap-2 border-b-4 border-[#14110f] p-2.5" style={{ background: T.tool }}>
            <div className="flex min-w-[170px] flex-1 basis-[200px] items-center border-[3px] border-[#14110f]"
              style={{ background: T.field, boxShadow: `3px 3px 0 ${T.shadow}` }}>
              <span className="px-2 text-[13px] text-[#8f8c7f]">🔍</span>
              <input value={search} onChange={(e) => { setSearch(e.target.value); resetScroll(); }} placeholder="SEARCH NAME…"
                className="min-w-0 flex-1 border-none bg-transparent py-[9px] pl-0 pr-2 text-xs outline-none" style={{ color: T.ink }} />
            </div>

            <div className="relative flex-none">
              <button onClick={() => setSortOpen((o) => !o)}
                className="flex cursor-pointer items-center gap-2 border-[3px] border-[#14110f] px-3 py-[9px] text-[11px]"
                style={{ background: T.field, boxShadow: `3px 3px 0 ${T.shadow}`, color: T.ink }}>
                SORT: {SORTS.find((s) => s.key === sortKey)?.label} <span className="text-[8px]">▼</span>
              </button>
              {sortOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setSortOpen(false)} />
                  <div className="absolute left-0 top-[calc(100%+5px)] z-[31] min-w-[170px] border-[3px] border-[#14110f] p-1"
                    style={{ background: T.field, boxShadow: `5px 5px 0 ${T.shadow}` }}>
                    {SORTS.map((so) => (
                      <button key={so.key} onClick={() => { setSortKey(so.key); setSortOpen(false); resetScroll(); }}
                        className={`${PRESS} block w-full cursor-pointer border-none px-[9px] py-2 text-left text-[8px]`}
                        style={{ background: sortKey === so.key ? "#c4231c" : "transparent", color: sortKey === so.key ? "#fff" : T.ink }}>
                        {so.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-none border-[3px] border-[#14110f]" style={{ boxShadow: `3px 3px 0 ${T.shadow}` }}>
              {(["grid", "list"] as ViewMode[]).map((v, i) => (
                <button key={v} onClick={() => { setView(v); resetScroll(); }}
                  className={`${PRESS} cursor-pointer border-none px-[11px] py-[9px] text-[9px] ${i === 0 ? "border-r-[3px] border-[#14110f]" : ""}`}
                  style={{ background: view === v ? "#c4231c" : T.field, color: view === v ? "#fff" : T.ink }}>
                  {v === "grid" ? "▦ GRID" : "≣ LIST"}
                </button>
              ))}
            </div>
          </div>

          {/* FILTER RAIL */}
          <div className="flex flex-none flex-col gap-[7px] border-b-4 border-[#14110f] px-2.5 py-2" style={{ background: T.rail }}>
            <div className="flex flex-wrap items-center gap-[5px]">
              <span className={`${PRESS} mr-[3px] text-[8px] text-[#8f8c7f]`}>GEN</span>
              {GENS.map((g) => (
                <button key={g.key} className={PRESS} style={chip(activeGen === g.key, "#c4231c")}
                  onClick={() => { setActiveGen(g.key); resetScroll(); }}>{g.label}</button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-[5px]">
              <span className={`${PRESS} mr-[3px] text-[8px] text-[#8f8c7f]`}>TYPE</span>
              {TYPE_ORDER.map((t) => (
                <button key={t} className={PRESS} style={chip(activeType === t, typeColor(t))}
                  onClick={() => { setActiveType(activeType === t ? null : t); resetScroll(); }}>{t.toUpperCase()}</button>
              ))}
            </div>
          </div>

          {/* SCROLL AREA */}
          <div ref={setScrollRef} onScroll={onScroll} className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto" style={{ background: T.scroll }}>
            {booting && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4" style={{ color: T.muted }}>
                <div className="h-11 w-11 animate-spin rounded-full border-[5px] border-[#14110f] border-t-[#c4231c]" />
                <div className={`${PRESS} text-[10px]`}>LOADING DEX…</div>
              </div>
            )}
            {!booting && !filtered.typeLoading && filtered.list.length === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3" style={{ color: T.muted }}>
                <div className="text-[40px]">🕳️</div>
                <div className={`${PRESS} text-[9px]`}>NO POKÉMON FOUND</div>
              </div>
            )}

            <div className="relative" style={{ height: Math.max(totalHeight, 1) }}>
              {rows.map(({ r, cells }) => (
                <div key={r} style={
                  isList
                    ? { position: "absolute", left: "50%", transform: "translateX(-50%)", width: listW, top: r * rowH + 10, height: rowH - gap }
                    : { position: "absolute", left: 10, right: 10, top: r * rowH + 10, height: rowH - gap, display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))`, gap }
                }>
                  {cells.map((item) => (
                    <Card key={item.id} item={item} d={detailCache.current[item.id]} T={T} isDark={isDark} isList={isList} />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="flex h-[clamp(12px,2vw,20px)] flex-none items-center justify-between border-t-[5px] border-[#14110f] px-[clamp(14px,3vw,30px)]" style={{ background: T.footer }}>
          <div className="flex gap-[5px]">{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 bg-[#14110f]" />)}</div>
          <div className="text-[9px] text-[#ffd6d3]" style={{ fontFamily: "var(--font-silk)" }}>◀ D-PAD ● A ● B ▶</div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes pdxBlip { 0%,100%{opacity:1} 50%{opacity:.25} }
        @keyframes pdxShimmer { 100% { transform: translateX(100%); } }
        .pdx-skel { overflow: hidden; }
        .pdx-skel::after {
          content: ""; position: absolute; inset: 0; transform: translateX(-100%);
          background: linear-gradient(90deg, transparent, rgba(255,255,255,.45), transparent);
          animation: pdxShimmer 1.15s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}

/* ------------------------------------------------------------------ card */

function Card({ item, d, T, isDark, isList }: {
  item: PokemonRef; d?: PokemonDetail; T: Theme; isDark: boolean; isList: boolean;
}) {
  const { primary, wrapBg, badges } = typeBits(d, isDark);
  const cardStyle: React.CSSProperties = {
    background: T.cardBg, color: T.ink, boxShadow: `4px 4px 0 ${T.shadow}`, borderTop: `6px solid ${primary}`,
  };
  const cls =
    "flex h-full cursor-pointer items-center border-[3px] border-[#14110f] p-2.5 no-underline transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5";

  if (!isList) {
    return (
      <Link href={`/pokemons/${item.id}`} className={cls} style={cardStyle} scroll={false}>
        <div className="flex w-full flex-col items-center">
          <div className="mb-2 self-start text-[8px] font-[family-name:var(--font-press)]" style={{ color: T.sub }}>{pad4(item.id)}</div>
          <SpriteBox id={item.id} name={item.name} size={76} wrapBg={wrapBg} track={T.track} />
          <div className="mt-1.5 max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-center text-[13px] font-bold capitalize">{item.name}</div>
          <div className="mt-1.5 flex min-h-[20px] flex-wrap justify-center gap-1">
            {d
              ? badges.map((b) => <span key={b} style={badgeStyle(typeColor(b))} className="font-[family-name:var(--font-press)]">{b.toUpperCase()}</span>)
              : <>
                  <span className="pdx-skel relative block h-5 w-9" style={{ background: T.track, border: "2px solid #14110f" }} aria-hidden />
                  <span className="pdx-skel relative block h-5 w-8" style={{ background: T.track, border: "2px solid #14110f" }} aria-hidden />
                </>}
          </div>
        </div>
      </Link>
    );
  }

  const sv: Record<string, number> = {};
  d?.stats.forEach((x) => (sv[x.stat.name] = x.base_stat));
  const stats = d ? ([
    ["HP", sv.hp], ["ATK", sv.attack], ["DEF", sv.defense],
    ["SP.A", sv["special-attack"]], ["SP.D", sv["special-defense"]], ["SPE", sv.speed],
  ] as [string, number][]) : [];
  const total = d ? d.stats.reduce((s, x) => s + x.base_stat, 0) : 0;

  return (
    <Link href={`/pokemons/${item.id}`} className={cls} style={cardStyle} scroll={false}>
      <div className="flex w-full items-center gap-[13px]">
        <SpriteBox id={item.id} name={item.name} size={56} wrapBg={wrapBg} track={T.track} />
        <div className="flex min-w-[96px] flex-none flex-col gap-1">
          <div className="text-[8px] font-[family-name:var(--font-press)]" style={{ color: T.sub }}>{pad4(item.id)}</div>
          <div className="overflow-hidden text-ellipsis whitespace-nowrap text-[15px] font-bold capitalize">{item.name}</div>
          <div className="flex min-h-[20px] flex-wrap gap-1">
            {d
              ? badges.map((b) => <span key={b} style={badgeStyle(typeColor(b))} className="font-[family-name:var(--font-press)]">{b.toUpperCase()}</span>)
              : <>
                  <span className="pdx-skel relative block h-5 w-9" style={{ background: T.track, border: "2px solid #14110f" }} aria-hidden />
                  <span className="pdx-skel relative block h-5 w-8" style={{ background: T.track, border: "2px solid #14110f" }} aria-hidden />
                </>}
          </div>
        </div>
        {d && (
          <div className="ml-auto flex flex-wrap items-center justify-end gap-3.5">
            <div className="flex flex-col gap-1 text-[11px] leading-tight">
              <div><span style={{ color: T.sub }}>HT</span> {d.height / 10} m</div>
              <div><span style={{ color: T.sub }}>WT</span> {d.weight / 10} kg</div>
            </div>
            <div className="flex gap-[5px]">
              {stats.map(([l, v]) => (
                <div key={l} className="min-w-[28px] text-center">
                  <div className="text-[6px] font-[family-name:var(--font-press)]" style={{ color: T.sub }}>{l}</div>
                  <div className="mt-[3px] text-[13px] font-bold">{v}</div>
                </div>
              ))}
            </div>
            <div className="border-l-2 pl-3 text-center" style={{ borderColor: T.sub }}>
              <div className="text-[6px] font-[family-name:var(--font-press)]" style={{ color: T.sub }}>TOT</div>
              <div className="mt-[3px] text-[15px] font-bold">{total}</div>
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}

/* ------------------------------------------------------------- sprite box */

/** Bordered sprite tile with a shimmer skeleton until the image loads. */
function SpriteBox({ id, name, size, wrapBg, track }: {
  id: number; name: string; size: number; wrapBg: string; track: string;
}) {
  const [ready, setReady] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // A cached image can finish loading before React attaches onLoad, so that
    // event never fires (common with virtualization: a card scrolls out mid-load
    // and back in once the sprite is cached). Reconcile with the element state.
    if (imgRef.current?.complete) setReady(true);
  }, []);
  return (
    <div className="relative flex flex-none items-center justify-center border-2 border-[#14110f] p-1" style={{ background: wrapBg }}>
      {!ready && <span className="pdx-skel absolute inset-1" style={{ background: track }} aria-hidden />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={spriteUrl(id)}
        alt={name}
        loading="lazy"
        onLoad={() => setReady(true)}
        onError={() => setReady(true)}
        className="[image-rendering:pixelated] transition-opacity duration-200"
        style={{ width: size, height: size, opacity: ready ? 1 : 0 }}
      />
    </div>
  );
}
