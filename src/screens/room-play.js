import { el } from "../app/dom.js";
import { appState } from "../app/state.js";
import { dispatchGameAction, startRound, handleTurnTimeout } from "../firebase/rooms.js";
import { saveSecret, clearSecret } from "../firebase/secrets.js";
import { recordMatch } from "../firebase/matches.js";
import { createTurnTimer } from "../components/turn-timer.js";
import { createTurnNotifier } from "../components/turn-popup.js";
import { createRevealGate } from "../components/reveal-gate.js";
import { burstConfetti } from "../components/confetti.js";

// Pengelola arena bermain untuk satu modul game di dalam layar Room.
export function createPlayController({ code, me, onRequestChangeGame, onRequestLeave }) {
  const root = el("div", { className: "room-play stack" });
  const scoreBar = el("div", { className: "room-scoreboard" });
  const turnBanner = el("div", { className: "room-turn-banner" });
  const timerSlot = el("div", { className: "room-timer-slot" });
  const pauseBanner = el("div", { className: "alert" });
  pauseBanner.hidden = true;
  const boardContainer = el("div", { className: "room-board-container" });
  const resultBox = el("div", { className: "shell-card shell-card--compact stack room-result" });
  resultBox.hidden = true;
  const actionError = el("div", { className: "alert alert--error" });
  actionError.hidden = true;

  const topActions = el(
    "div",
    { className: "row room-play-actions" },
    el("button", {
      className: "btn btn-secondary",
      type: "button",
      text: "Ganti game",
      on: { click: () => onRequestChangeGame() }
    }),
    el("button", {
      className: "btn btn-danger",
      type: "button",
      text: "Keluar",
      on: { click: () => onRequestLeave() }
    })
  );

  root.append(
    el("div", { className: "shell-topbar" }, scoreBar, topActions),
    turnBanner,
    timerSlot,
    pauseBanner,
    boardContainer,
    actionError,
    resultBox
  );

  let mountedGameId = null;
  let mountedGame = null;
  let lastRoundNumber = null;
  let respondingKey = null;
  let recordedMatchKey = null;
  let lastArgs = null;
  let wasRevealing = false;

  // Menahan hasil selama animasi pengungkapan (docs/SPEC.md 6.6)
  const revealGate = createRevealGate({
    onChange: () => {
      if (lastArgs) update(lastArgs);
    }
  });
  boardContainer.addEventListener("pointerdown", () => {
    if (revealGate.isActive()) revealGate.skip();
  });

  const turnTimer = createTurnTimer({
    onTimeout: () => {
      if (mountedGame) {
        handleTurnTimeout({ code, game: mountedGame }).catch(() => {});
      }
    }
  });
  timerSlot.appendChild(turnTimer.root);
  const turnNotifier = createTurnNotifier();

  function renderScoreboard(room, game) {
    const order = room.playerOrder || [];
    const players = room.players || {};
    const gameScores = room.scores?.[game.id] || {};

    const chips = order.map((uid) => {
      const p = players[uid] || { name: "Pemain", color: "#ff6b4a" };
      const wins = gameScores[uid] || 0;
      return el(
        "div",
        { className: "score-chip" },
        el("span", {
          className: "room-player__dot",
          attrs: { style: `background:${p.color || "#ff6b4a"}` }
        }),
        el("span", { text: `${p.name}: ${wins}` })
      );
    });

    if (game.kind !== "coop" && (gameScores.draw || 0) > 0) {
      chips.push(el("div", { className: "score-chip muted", text: `Seri: ${gameScores.draw}` }));
    }

    scoreBar.replaceChildren(...chips);
  }

  function renderResult(room, game) {
    const result = room.round?.result;
    if (!result) {
      resultBox.hidden = true;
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
            actionError.textContent = err?.message || "Gagal memulai ronde baru.";
            actionError.hidden = false;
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

    resultBox.replaceChildren(
      el("h2", { text: headline }),
      el("div", { className: "row" }, playAgainBtn, changeBtn)
    );
    resultBox.hidden = false;
  }

  function update(args) {
    const { room, game, mySecret, disconnectedNames = [] } = args;
    if (!room?.round || !game) return;
    lastArgs = args;

    const round = room.round;
    const isMyTurn = round.turnUid === me && !round.result && !round.paused;
    const players = room.players || {};

    const revealing = revealGate.observe(round, game.revealMs);
    // Selama animasi, skor dan hasil belum diperbarui agar tidak membocorkan hasil
    if (!revealing || scoreBar.childElementCount === 0) renderScoreboard(room, game);
    if (revealing) resultBox.hidden = true;
    else renderResult(room, game);
    // Konfeti hanya untuk pemenang, tepat saat hasil diumumkan setelah animasi
    if (wasRevealing && !revealing && round.result && !round.result.draw) {
      if ((round.result.winnerUids || []).includes(me)) burstConfetti();
    }
    wasRevealing = revealing;

    if (round.result) {
      const matchKey = `${code}_${round.number}_${game.id}`;
      if (recordedMatchKey !== matchKey) {
        recordedMatchKey = matchKey;
        recordMatch({ room, game }).catch((err) => {
          console.error("Gagal mencatat riwayat pertandingan:", err);
          // Izinkan percobaan ulang pada pembaruan room berikutnya
          if (recordedMatchKey === matchKey) recordedMatchKey = null;
        });
      }
    }

    turnTimer.update({
      turnDeadline: round.turnDeadline,
      turnSeconds: room.settings?.turnSeconds,
      paused: round.paused,
      finished: Boolean(round.result)
    });

    turnNotifier.update({
      isMyTurn,
      soundEnabled: appState.profile?.settings?.sound !== false
    });

    if (disconnectedNames.length > 0) {
      pauseBanner.textContent = `Menunggu ${disconnectedNames.join(", ")} tersambung kembali… Permainan dijeda.`;
      pauseBanner.hidden = false;
    } else {
      pauseBanner.hidden = true;
    }

    if (revealing) {
      turnBanner.textContent = `Ronde ${round.number} • Hasilnya…`;
      turnBanner.className = "room-turn-banner room-turn-banner--active";
    } else if (round.result) {
      turnBanner.textContent = `Ronde ${round.number} selesai`;
      turnBanner.className = "room-turn-banner";
    } else if (round.turnUid === null) {
      turnBanner.textContent = `Ronde ${round.number} • Semua pemain memilih bersamaan`;
      turnBanner.className = "room-turn-banner room-turn-banner--active";
    } else if (isMyTurn) {
      turnBanner.textContent = `Ronde ${round.number} • Giliranmu!`;
      turnBanner.className = "room-turn-banner room-turn-banner--mine";
    } else {
      const turnName = players[round.turnUid]?.name || "Lawan";
      turnBanner.textContent = `Ronde ${round.number} • Giliran ${turnName}`;
      turnBanner.className = "room-turn-banner";
    }

    // Jika ronde baru dimulai pada game berahasia, bersihkan secret lama
    if (game.usesSecrets && lastRoundNumber !== null && lastRoundNumber !== round.number) {
      clearSecret(code, me);
    }
    lastRoundNumber = round.number;

    const ctx = {
      state: round.state,
      me,
      players,
      mySecret,
      settings: room.settings || {},
      isMyTurn,
      revealing,
      skipReveal: () => revealGate.skip(),
      // silent: untuk aksi otomatis (tutup kartu, lanjut soal) yang boleh ditolak tanpa pesan galat
      async dispatch(action, { silent = false } = {}) {
        if (!silent) actionError.hidden = true;
        const res = await dispatchGameAction({ code, game, action, uid: me });
        if (!res.ok && !silent) {
          actionError.textContent = res.reason || "Gerakan tidak sah.";
          actionError.hidden = false;
        }
        return res;
      },
      async saveSecret(data) {
        await saveSecret(code, me, { ...data, roundNumber: round.number });
      }
    };

    if (mountedGameId !== game.id) {
      if (mountedGame && typeof mountedGame.unmount === "function") {
        mountedGame.unmount();
      }
      boardContainer.replaceChildren();
      mountedGameId = game.id;
      mountedGame = game;
      game.mount(boardContainer, ctx);
    } else {
      game.update(ctx);
    }

    // Pola penjawab / commit-reveal otomatis untuk game yang memakai secrets
    if (
      game.usesSecrets &&
      typeof game.respond === "function" &&
      !round.result &&
      !round.paused &&
      mySecret &&
      mySecret.roundNumber === round.number
    ) {
      const autoAction = game.respond(round.state, mySecret, me);
      if (autoAction) {
        // State ikut masuk kunci: jawaban yang sama persis (misalnya "Lebih tinggi" dua kali
        // dalam satu ronde) tetap harus terkirim untuk tebakan yang berbeda.
        const key = `${game.id}:${round.number}:${JSON.stringify(autoAction)}:${JSON.stringify(round.state)}`;
        if (respondingKey !== key) {
          respondingKey = key;
          dispatchGameAction({ code, game, action: autoAction, uid: me })
            .then((res) => {
              if (!res?.ok && respondingKey === key) respondingKey = null;
            })
            .catch(() => {
              if (respondingKey === key) respondingKey = null;
            });
        }
      }
    }
  }

  function unmount() {
    turnTimer.destroy();
    turnNotifier.destroy();
    if (mountedGame && typeof mountedGame.unmount === "function") {
      mountedGame.unmount();
    }
    mountedGame = null;
    mountedGameId = null;
    // Reset agar ronde bernomor sama pada game lain/ronde berikutnya tidak dianggap sudah dijawab
    respondingKey = null;
    lastRoundNumber = null;
    lastArgs = null;
    wasRevealing = false;
    revealGate.reset();
  }

  return { root, timerSlot, update, unmount };
}
