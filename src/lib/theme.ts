import { useEffect, useState } from "preact/hooks";
import type { ThemePref } from "./store";

const dark = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches;

/** The theme actually on screen: the person's choice, or the phone's setting when they haven't chosen. */
export function useEffectiveTheme(pref: ThemePref): "light" | "dark" {
  const [sys, setSys] = useState(dark() ? "dark" : "light");
  useEffect(() => {
    const m = matchMedia("(prefers-color-scheme: dark)");
    const on = () => setSys(m.matches ? "dark" : "light");
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  const eff = pref === "system" ? (sys as "light" | "dark") : pref;
  useEffect(() => {
    const root = document.documentElement;
    if (pref === "system") delete root.dataset.theme; else root.dataset.theme = pref;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", eff === "dark" ? "#000000" : "#1f6fc4");
  }, [pref, eff]);
  return eff;
}
