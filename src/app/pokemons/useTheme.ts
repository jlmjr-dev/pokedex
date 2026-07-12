"use client";

import { useEffect, useState } from "react";
import type { ThemeName } from "@/app/pokemons/types";

export type Theme = {
  pageA: string; pageB: string; device: string; headA: string; headB: string;
  screenBorder: string; screenBg: string; tool: string; rail: string; scroll: string;
  cardBg: string; ink: string; sub: string; muted: string; panel: string; tile: string;
  field: string; footer: string; tileText: string; track: string; shadow: string;
};

export const THEMES: Record<ThemeName, Theme> = {
  light: {
    pageA: "#8f1712", pageB: "#851410", device: "#c4231c", headA: "#d13129", headB: "#c4231c",
    screenBorder: "#14110f", screenBg: "#111", tool: "#dedcce", rail: "#efeee4", scroll: "#e8e6d8",
    cardBg: "#fbfbf7", ink: "#14110f", sub: "#a19e94", muted: "#6b685d", panel: "#e8e6d8",
    tile: "#fbfbf7", field: "#fbfbf7", footer: "#a71c15", tileText: "#3a382f", track: "#d9d7c8",
    shadow: "#14110f",
  },
  dark: {
    pageA: "#2a0a08", pageB: "#230807", device: "#8a1710", headA: "#a01912", headB: "#8a1710",
    screenBorder: "#000", screenBg: "#05070a", tool: "#242936", rail: "#1d222e", scroll: "#161a24",
    cardBg: "#262c3a", ink: "#eef0f4", sub: "#7c8698", muted: "#9aa4b4", panel: "#161a24",
    tile: "#262c3a", field: "#2f3644", footer: "#5c110c", tileText: "#c9ceda", track: "#3a4152",
    shadow: "#000",
  },
};

const KEY = "pdx-theme";

/** Theme state persisted in localStorage and synced across component trees / tabs. */
export function useTheme(): [ThemeName, Theme, () => void] {
  const [name, setName] = useState<ThemeName>("light");

  useEffect(() => {
    const stored = (localStorage.getItem(KEY) as ThemeName) || "light";
    setName(stored);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) setName(e.newValue as ThemeName);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggle = () =>
    setName((t) => {
      const next: ThemeName = t === "dark" ? "light" : "dark";
      localStorage.setItem(KEY, next);
      // notify same-tab listeners (storage event only fires cross-tab)
      window.dispatchEvent(new StorageEvent("storage", { key: KEY, newValue: next }));
      return next;
    });

  return [name, THEMES[name], toggle];
}
