import { el } from "../app/dom.js";
import { startRound } from "../firebase/rounds.js";
import { clearSecret } from "../firebase/secrets.js";

// Kotak hasil ronde: pengumuman menang/seri/kecocokan, tombol "Main lagi" dan "Ganti game".
export function createResultPanel({ code, me, onRequestChangeGame, onError }) {
  const root = el("div", { className: "shell-card shell-card--compact stack room-result" });
  root.hidden = true;

  function hide() {
    root.hidden = true;
  }

  function render(room, game) {
    const result = room.round?.result;
    if (!result) {
      hide();
      return;
    }

    const players = room.players || {};
    let headline = "Ronde selesai!";
    if (game.kind === "coop" && result.coopScore) {
      headline = `Tingkat kecocokan ${result.coopScore.matched} dari ${result.coopScore.total}!`;
    } else if (result.draw) {
      headline = "Hasil: Seri! 🤝";
    } else if ((result.winnerUids || []).includes(me)) {
      headline = "Kamu menang! 🎉";
    } else {
      const winnerNames = (result.winnerUids || [])
        .map((uid) => players[uid]?.name || "Pemain")
        .join(", ");
      headline = `${winnerNames} menang! 🏆`;
    }

    const playAgainBtn = el("button", {
      className: "btn btn-primary",
      type: "button",
      text: "Main lagi",
      on: {
        click: async () => {
          playAgainBtn.disabled = true;
          try {
            if (game.usesSecrets) await clearSecret(code, me);
            const started = await startRound({ code, game });
            if (!started) playAgainBtn.disabled = false;
          } catch (err) {
            onError(err?.message || "Gagal memulai ronde baru.");
            playAgainBtn.disabled = false;
          }
        }
      }
    });

    const changeBtn = el("button", {
      className: "btn btn-secondary",
      type: "button",
      text: "Ganti game",
      on: { click: () => onRequestChangeGame() }
    });

    root.replaceChildren(
      el("h2", { text: headline }),
      el("div", { className: "row" }, playAgainBtn, changeBtn)
    );
    root.hidden = false;
  }

  return { root, render, hide };
}
