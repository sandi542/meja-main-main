import { el } from "../app/dom.js";

const DEFAULT_TITLE = "Meja Main Main";
const TURN_TITLE = "● Giliranmu! — Meja Main Main";

export function playTurnChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.setValueAtTime(659.25, now + 0.09); // E5
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
    osc.onended = () => ctx.close().catch(() => {});
  } catch {
    // Abaikan jika browser memblokir autoplay audio sebelum interaksi
  }
}

export function createTurnNotifier() {
  let popupEl = null;
  let hideTimer = null;
  let wasMyTurn = false;

  function dismiss() {
    clearTimeout(hideTimer);
    hideTimer = null;
    if (popupEl) {
      popupEl.remove();
      popupEl = null;
    }
  }

  function showPopup() {
    dismiss();
    popupEl = el(
      "div",
      {
        className: "turn-popup",
        attrs: { role: "status", "aria-live": "polite" },
        on: { click: dismiss }
      },
      el("div", { className: "turn-popup__badge", text: "✨ Giliranmu!" })
    );
    document.body.appendChild(popupEl);
    hideTimer = setTimeout(dismiss, 2500);
  }

  function update({ isMyTurn, soundEnabled = true }) {
    document.title = isMyTurn ? TURN_TITLE : DEFAULT_TITLE;

    if (isMyTurn && !wasMyTurn) {
      showPopup();
      if (soundEnabled) {
        playTurnChime();
      }
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(120);
      }
    } else if (!isMyTurn) {
      dismiss();
    }

    wasMyTurn = Boolean(isMyTurn);
  }

  function destroy() {
    dismiss();
    document.title = DEFAULT_TITLE;
    wasMyTurn = false;
  }

  return { update, destroy };
}
