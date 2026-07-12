// Pure, server-safe constants & helpers (no hooks, no "use client").
import type { PokemonDetail } from "@/app/pokemons/types";
import { typeColor } from "@/app/colors";

export const TYPE_ORDER = [
  "normal", "fire", "water", "electric", "grass", "ice", "fighting", "poison",
  "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark",
  "steel", "fairy",
];

export const GENS = [
  { key: "all", label: "ALL" },
  { key: "1", label: "I", min: 1, max: 151 },
  { key: "2", label: "II", min: 152, max: 251 },
  { key: "3", label: "III", min: 252, max: 386 },
  { key: "4", label: "IV", min: 387, max: 493 },
  { key: "5", label: "V", min: 494, max: 649 },
  { key: "6", label: "VI", min: 650, max: 721 },
  { key: "7", label: "VII", min: 722, max: 809 },
  { key: "8", label: "VIII", min: 810, max: 905 },
  { key: "9", label: "IX", min: 906, max: 1025 },
] as const;

export const SORTS = [
  { key: "number", label: "NUMBER" },
  { key: "name", label: "NAME" },
  { key: "total", label: "TOTAL" },
  { key: "hp", label: "HP" },
  { key: "attack", label: "ATTACK" },
  { key: "defense", label: "DEFENSE" },
  { key: "special-attack", label: "SP.ATK" },
  { key: "special-defense", label: "SP.DEF" },
  { key: "speed", label: "SPEED" },
] as const;

export const STAT_KEYS = new Set([
  "hp", "attack", "defense", "special-attack", "special-defense", "speed",
]);

export const STAT_LABEL: Record<string, string> = {
  hp: "HP", attack: "ATK", defense: "DEF",
  "special-attack": "SP.ATK", "special-defense": "SP.DEF", speed: "SPD",
};

export const GAP = 12;
export const PRESS = "font-[family-name:var(--font-press)]";
export const pad4 = (id: number) => "#" + String(id).padStart(4, "0");

export const badgeStyle = (c: string): React.CSSProperties => ({
  background: c, color: "#fff", fontSize: 7, padding: "4px 5px",
  border: "2px solid #14110f", textShadow: "1px 1px 0 rgba(0,0,0,.4)",
});

/** Primary color + split-background for one/two type cards. */
export function typeBits(d: PokemonDetail | undefined, isDark: boolean) {
  const alpha = isDark ? "44" : "2e";
  const primary = d ? typeColor(d.types[0].type.name) : isDark ? "#3a4152" : "#c9c6b8";
  let wrapBg: string;
  if (d && d.types.length > 1) {
    const c1 = typeColor(d.types[0].type.name);
    const c2 = typeColor(d.types[1].type.name);
    wrapBg = `linear-gradient(135deg, ${c1}${alpha} 0 50%, ${c2}${alpha} 50% 100%)`;
  } else {
    wrapBg = primary + alpha;
  }
  return { primary, wrapBg, badges: d ? d.types.map((t) => t.type.name) : [] };
}
