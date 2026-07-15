"use client";

import { useSyncExternalStore } from "react";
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

/* One shared store for every useTheme() caller. The previous version kept a
   separate useState per caller and did side effects (localStorage + a manual
   `storage` event) INSIDE the setState updater. That updater is impure: React
   double-invokes it (Strict Mode) and the dispatched event re-enters setState
   with a plain value, which interleaves with the functional updates and can
   drop a toggle, so the button "needs a second click." A single external store
   read/written synchronously per click removes the race and keeps all callers
   (list, modal, detail) perfectly in sync. */
let current: ThemeName = "light";
const listeners = new Set<() => void>();
let started = false;

function readStored(): ThemeName {
  const v = typeof window === "undefined" ? null : localStorage.getItem(KEY);
  return v === "dark" || v === "light" ? v : "light";
}

function subscribe(cb: () => void): () => void {
  if (!started) {
    started = true;
    current = readStored();
    window.addEventListener("storage", (e) => {
      if (e.key === KEY) {
        current = readStored();
        listeners.forEach((l) => l());
      }
    });
  }
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function setTheme(next: ThemeName) {
  if (next === current) return;
  current = next;
  if (typeof window !== "undefined") localStorage.setItem(KEY, next);
  listeners.forEach((l) => l());
}

/** Theme state persisted in localStorage and shared across all callers / tabs. */
export function useTheme(): [ThemeName, Theme, () => void] {
  const name = useSyncExternalStore(
    subscribe,
    () => current,
    () => "light" as ThemeName,
  );
  const toggle = () => setTheme(current === "dark" ? "light" : "dark");
  return [name, THEMES[name], toggle];
}
