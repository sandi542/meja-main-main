import { el } from "../app/dom.js";

const COLORS = ["#ff6b4a", "#fde047", "#22c55e", "#3b82f6", "#a855f7", "#ec4899"];
const COUNT = 28;
const LIFETIME_MS = 2600;

// Konfeti sederhana murni CSS untuk pemenang (docs/SPEC.md 6.6). Tanpa pustaka.
export function burstConfetti() {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  const layer = el("div", { className: "confetti-layer", attrs: { "aria-hidden": "true" } });
  for (let i = 0; i < COUNT; i += 1) {
    const piece = el("span", { className: "confetti-piece" });
    piece.style.setProperty("--x", `${Math.round(Math.random() * 100)}vw`);
    piece.style.setProperty("--drift", `${Math.round(Math.random() * 120 - 60)}px`);
    piece.style.setProperty("--delay", `${Math.round(Math.random() * 400)}ms`);
    piece.style.setProperty("--color", COLORS[i % COLORS.length]);
    layer.appendChild(piece);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), LIFETIME_MS + 500);
}
