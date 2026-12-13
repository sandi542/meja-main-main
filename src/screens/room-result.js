import { el } from "../app/dom.js";
import { startRound } from "../firebase/rounds.js";
import { clearSecret } from "../firebase/secrets.js";
import { createResultScene } from "../components/result-scene.js";
import { sceneKey } from "../app/result-scene.js";

function headlineFor(room, game, me) {
  const result = room.round.result;
  const players = room.players || {};
  if (game.kind === "coop" && result.coopScore) {
    return `Tingkat kecocokan ${result.coopScore.matched} dari ${result.coopScore.total}!`;
  }
  if (result.draw) return "Hasil: Seri! 🤝";
  if ((result.winnerUids || []).includes(me)) return "Kamu menang! 🎉";
  const winnerNames = (result.winnerUids || []).map((uid) => players[uid]?.name || "Pemain").join(", ");
  return winnerNames ? `${winnerNames} menang! 🏆` : "Ronde selesai!";
}

// Kotak hasil ronde: pengumuman menang/seri/kecocokan, adegan avatar (SPEC 6.7), tombol
// "Main lagi" dan "Ganti game". Elemen dibuat sekali; render() dipanggil di setiap perubahan
// room, jadi adegan hanya dibuat ulang jika hasilnya berubah agar animasinya tidak terulang.
export function createResultPanel({ code, me, onRequestChangeGame, onError }) {
  let currentGame = null;
  let currentKey = null;

  const headline = el("h2");
  const sceneSlot = el("div", { className: "room-result__scene" });

  const playAgainBtn = el("button", {
    className: "btn btn-primary",
    type: "button",
    text: "Main lagi",
    on: {
      click: async () => {
        const game = currentGame;
        if (!game) return;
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

  const root = el(
    "div",
    { className: "shell-card shell-card--compact stack room-result" },
    headline,
    sceneSlot,
    el("div", { className: "row" }, playAgainBtn, changeBtn)
  );
  root.hidden = true;

  function hide() {
    root.hidden = true;
    currentKey = null;
    sceneSlot.replaceChildren();
  }

  function render(room, game) {
    const result = room.round?.result;
    if (!result) {
      hide();
      return;
    }
    currentGame = game;
    headline.textContent = headlineFor(room, game, me);

    const key = sceneKey({
      roundNumber: room.round.number,
      result,
      kind: game.kind,
      players: room.players
    });
    if (key !== currentKey) {
      currentKey = key;
      playAgainBtn.disabled = false;
      const scene = createResultScene({ room, game });
      sceneSlot.replaceChildren(...(scene ? [scene] : []));
      sceneSlot.hidden = !scene;
    }
    root.hidden = false;
  }

  return { root, render, hide };
}
