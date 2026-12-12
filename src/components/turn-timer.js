import { el } from "../app/dom.js";
import { toMillis } from "../firebase/rooms.js";
import { serverNow } from "../firebase/clock.js";

// Komponen timer giliran: bar menyusut + angka detik berdasarkan turnDeadline.
export function createTurnTimer({ onTimeout }) {
  const fill = el("div", { className: "turn-timer__fill" });
  const track = el("div", { className: "turn-timer__track" }, fill);
  const label = el("span", { className: "turn-timer__label" });
  const root = el("div", { className: "turn-timer" }, track, label);
  root.hidden = true;

  let intervalId = null;
  let activeDeadlineMs = 0;
  let totalMs = 0;
  let isPaused = false;
  let firedForDeadline = 0;

  function renderTick() {
    if (!activeDeadlineMs || totalMs <= 0) {
      root.hidden = true;
      return;
    }

    root.hidden = false;
    if (isPaused) {
      label.textContent = "Dijeda";
      return;
    }

    const remainingMs = Math.max(0, activeDeadlineMs - serverNow());
    const secondsLeft = Math.ceil(remainingMs / 1000);
    const ratio = Math.max(0, Math.min(1, remainingMs / totalMs));

    fill.style.width = `${(ratio * 100).toFixed(1)}%`;
    fill.classList.toggle("turn-timer__fill--urgent", secondsLeft <= 5);
    label.textContent = `${secondsLeft} dtk`;

    if (remainingMs <= 0 && firedForDeadline !== activeDeadlineMs) {
      firedForDeadline = activeDeadlineMs;
      if (typeof onTimeout === "function") {
        onTimeout();
      }
    }
  }

  function update({ turnDeadline, turnSeconds, paused, finished }) {
    const deadlineMs = toMillis(turnDeadline);
    const sec = Number(turnSeconds || 0);

    if (!deadlineMs || sec <= 0 || finished) {
      activeDeadlineMs = 0;
      totalMs = 0;
      root.hidden = true;
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      return;
    }

    activeDeadlineMs = deadlineMs;
    totalMs = sec * 1000;
    isPaused = Boolean(paused);

    renderTick();
    if (!intervalId) {
      intervalId = setInterval(renderTick, 200);
    }
  }

  function destroy() {
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  return { root, update, destroy };
}
