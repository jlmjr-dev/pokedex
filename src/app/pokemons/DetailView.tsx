"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { typeColor } from "@/app/colors";
import { useTheme } from "@/app/pokemons/useTheme";
import { badgeStyle, pad4, STAT_LABEL } from "@/app/pokemons/_shared";
import { artworkUrl, spriteUrl, type FullDetail } from "@/app/pokemons/services";

// Content of the detail view — used both inside the intercepting-route modal and
// on the full server-rendered /pokemons/[id] page. Data is fetched on the server;
// only the interactive bits (shiny toggle, cry, evo navigation) run on the client.
export default function DetailView({ data }: { data: FullDetail }) {
  const router = useRouter();
  const [, T] = useTheme();
  const [shiny, setShiny] = useState(false);

  const { detail: d, species, flavor, genus, evo } = data;
  const primary = typeColor(d.types[0].type.name);
  const isDark = T.ink !== "#14110f";
  const tile: React.CSSProperties = {
    border: "3px solid #14110f", background: T.tile, boxShadow: `3px 3px 0 ${T.shadow}`,
  };
  const secTitle = "mt-4 mb-2 text-[9px] font-[family-name:var(--font-press)]";

  const playCry = () => {
    const u = d.cries?.latest || d.cries?.legacy;
    if (u) {
      const a = new Audio(u);
      a.volume = 0.4;
      a.play().catch(() => {});
    }
  };

  const gender =
    species.gender_rate < 0
      ? "GENDERLESS"
      : `♀${(species.gender_rate / 8) * 100}% ♂${((8 - species.gender_rate) / 8) * 100}%`;

  return (
    <div className="flex h-full max-h-screen flex-col" style={{ background: T.panel }}>
      {/* header */}
      <div className="flex flex-none items-center border-b-[5px] border-[#14110f] px-3.5 py-3" style={{ background: primary }}>
        <button
          onClick={() => router.back()}
          className="h-[34px] w-[34px] flex-none cursor-pointer border-[3px] border-[#14110f] bg-[#fbfbf7] text-[15px] text-[#14110f] shadow-[3px_3px_0_#14110f]"
        >
          ✕
        </button>
        <div className="ml-2.5 min-w-0">
          <div className="text-[9px] font-[family-name:var(--font-press)] text-white/80">{pad4(d.id)}</div>
          <div className="mt-1.5 overflow-hidden text-ellipsis whitespace-nowrap text-[14px] font-[family-name:var(--font-press)] capitalize text-white [text-shadow:2px_2px_0_#14110f]">
            {d.name}
          </div>
        </div>
        <button
          onClick={playCry}
          title="Play cry"
          className="ml-auto h-[34px] flex-none cursor-pointer border-[3px] border-[#14110f] bg-[#fbfbf7] px-2.5 text-[11px] text-[#14110f] shadow-[3px_3px_0_#14110f]"
        >
          🔊 CRY
        </button>
      </div>

      {/* body */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4" style={{ color: T.ink }}>
        <div
          className="relative flex flex-col items-center border-4 border-[#14110f] p-3.5"
          style={{ background: primary + (isDark ? "33" : "18"), boxShadow: `5px 5px 0 ${T.shadow}` }}
        >
          <button
            onClick={() => setShiny((s) => !s)}
            className="absolute right-2 top-2 cursor-pointer border-2 border-[#14110f] px-1.5 py-[5px] text-[7px] font-[family-name:var(--font-press)] shadow-[2px_2px_0_#14110f]"
            style={{ background: shiny ? "#e3c226" : "#fbfbf7", color: "#14110f" }}
          >
            ✦ SHINY
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={artworkUrl(d.id, shiny)} alt={d.name} className="h-[min(220px,60vw)] w-[min(220px,60vw)] object-contain" />
          <div className="mt-2 flex gap-1.5">
            {d.types.map((t) => (
              <span key={t.type.name} style={badgeStyle(typeColor(t.type.name))} className="font-[family-name:var(--font-press)]">
                {t.type.name.toUpperCase()}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-3.5 p-2.5 text-xs leading-[1.7]" style={{ ...tile, color: T.tileText }}>
          {flavor || "No data recorded."}
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2">
          {[
            ["SPECIES", genus || "—"],
            ["HEIGHT", `${d.height / 10} m`],
            ["WEIGHT", `${d.weight / 10} kg`],
            ["BASE EXP", d.base_experience ?? "—"],
            ["CATCH RATE", species.capture_rate ?? "—"],
            ["GENDER", gender],
          ].map(([label, value]) => (
            <div key={label as string} className="px-2.5 py-2" style={tile}>
              <div className="text-[7px] font-[family-name:var(--font-press)]" style={{ color: T.sub }}>{label}</div>
              <div className="mt-1.5 text-[14px] font-bold capitalize">{value}</div>
            </div>
          ))}
        </div>

        <div className={secTitle} style={{ color: T.muted }}>ABILITIES</div>
        <div className="flex flex-wrap gap-1.5">
          {d.abilities.map((a) => (
            <span
              key={a.ability.name}
              className="border-[3px] border-[#14110f] px-[9px] py-1.5 text-[11px] font-bold capitalize"
              style={{ background: T.tile, color: T.ink, boxShadow: `3px 3px 0 ${T.shadow}` }}
            >
              {a.ability.name.replace(/-/g, " ")}{a.is_hidden ? " (H)" : ""}
            </span>
          ))}
        </div>

        <div className={secTitle} style={{ color: T.muted }}>BASE STATS</div>
        <div className="flex flex-col gap-[7px] p-2.5" style={tile}>
          {d.stats.map((st) => {
            const v = st.base_stat;
            const c = v >= 100 ? "#5CA93B" : v >= 60 ? "#d6a908" : "#C4231C";
            return (
              <div key={st.stat.name} className="flex items-center gap-2">
                <div className="w-[52px] flex-none text-[7px] font-[family-name:var(--font-press)]" style={{ color: T.muted }}>
                  {STAT_LABEL[st.stat.name] || st.stat.name}
                </div>
                <div className="w-[34px] flex-none text-right text-[13px] font-bold">{v}</div>
                <div className="h-3.5 flex-1 border-2 border-[#14110f]" style={{ background: T.track }}>
                  <div className="h-full" style={{ width: `${Math.min(100, (v / 255) * 100)}%`, background: c }} />
                </div>
              </div>
            );
          })}
          <div
            className="mt-0.5 flex justify-between border-t-2 border-dashed pt-[7px] text-[8px] font-[family-name:var(--font-press)]"
            style={{ borderColor: T.muted }}
          >
            <span style={{ color: T.muted }}>TOTAL</span>
            <span>{d.stats.reduce((s, x) => s + x.base_stat, 0)}</span>
          </div>
        </div>

        {evo.length > 1 && (
          <>
            <div className={secTitle} style={{ color: T.muted }}>EVOLUTION</div>
            <div className="flex flex-wrap items-center gap-1.5 p-2.5" style={tile}>
              {evo.map((m, i) => (
                <div key={m.id} className="flex items-center gap-1.5">
                  {i > 0 && <span className="text-[9px] font-[family-name:var(--font-press)]" style={{ color: T.sub }}>▶</span>}
                  <Link
                    href={`/pokemons/${m.id}`}
                    replace
                    className="flex cursor-pointer flex-col items-center gap-0.5 p-1.5 no-underline"
                    style={{
                      border: `2px solid ${m.id === d.id ? "#14110f" : "transparent"}`,
                      background: m.id === d.id ? primary + "22" : "transparent",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={spriteUrl(m.id)} alt={m.name} className="h-[52px] w-[52px] [image-rendering:pixelated]" />
                    <div className="text-center text-[10px] font-bold capitalize" style={{ color: T.ink }}>{m.name}</div>
                  </Link>
                </div>
              ))}
            </div>
          </>
        )}
        <div className="h-2" />
      </div>
    </div>
  );
}
