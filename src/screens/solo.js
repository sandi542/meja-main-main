import "../styles/solo.css";
import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import { getGameById } from "../games/index.js";
import { createRevealGate } from "../components/reveal-gate.js";
import { createResultScene } from "../components/result-scene.js";
import { burstConfetti } from "../components/confetti.js";
import { saveSoloResult } from "../firebase/solo-records.js";
import { withTimeout, CONNECT_TIMEOUT_MS } from "../app/with-timeout.js";
import {
  soloSettings,
  soloVariant,
  soloRecordKey,
  variantLabel,
  formatSoloScore
} from "../app/solo-records.js";

// Layar Main sendiri (docs/SPEC.md 3.10). Permainan berjalan di perangkat ini saja: tanpa room,
// tanpa Firestore saat bermain. Hanya hasil akhir yang disimpan sebagai rekor di profil.

function makeSeed(uid) {
  return `solo-${uid}-${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
}

function renderMissing(container, navigate) {
  container.appendChild(
    el(
      "main",
      { className: "shell-page" },
      createTopbar({ navigate, showBack: true, backTo: "/games" }),
      el(
        "section",
        { className: "shell-card stack" },
        el("h1", { text: "Tidak bisa main sendiri" }),
        el("p", { className: "muted", text: "Game ini belum punya mode Main sendiri." }),
        el("button", {
          className: "btn btn-primary",
          type: "button",
          text: "Kembali ke Pilih Game",
          on: { click: () => navigate("/games") }
        })
      )
    )
  );
}

export default function renderSoloScreen(container, { params, navigate }) {
  const game = getGameById(params.gameId);
  if (!game || !game.solo || typeof game.getSoloScore !== "function") {
    renderMissing(container, navigate);
    return undefined;
  }

  const me = appState.user.uid;
  const chosen = appState.soloSettings?.gameId === game.id ? appState.soloSettings.values : {};
  const settings = soloSettings(game, chosen);
  const variant = soloVariant(game, settings);
  const recordKey = soloRecordKey(game.id, variant);
  const player = {
    name: appState.profile?.displayName || "Kamu",
    avatar: appState.profile?.avatar || null
  };
  const players = { [me]: player };

  let state = null;
  let roundNumber = 0;
  let mounted = false;
  let destroyed = false;
  let wasRevealing = false;
  let savedRound = null;
  let saveInfo = null; // { status: "saving" | "done" | "error", merged? }
  let sceneRound = null;

  const recordLine = el("p", { className: "solo-record" });
  const scoreLine = el("div", { className: "room-turn-banner" });
  const boardContainer = el("div", { className: "room-board-container" });
  const actionError = el("div", { className: "alert alert--error" });
  actionError.hidden = true;

  const headline = el("h2");
  const detail = el("p", { className: "solo-result__detail" });
  const recordNote = el("p", { className: "solo-result__record" });
  const sceneSlot = el("div", { className: "room-result__scene" });
  const resultPanel = el(
    "div",
    { className: "shell-card shell-card--compact stack room-result solo-result" },
    headline,
    detail,
    recordNote,
    sceneSlot,
    el(
      "div",
      { className: "row" },
      el("button", {
        className: "btn btn-primary",
        type: "button",
        text: "Main lagi",
        on: { click: () => startRound() }
      }),
      el("button", {
        className: "btn btn-secondary",
        type: "button",
        text: "Ganti pengaturan",
        on: { click: () => navigate(`/game/${game.id}`) }
      })
    )
  );
  resultPanel.hidden = true;

  const revealGate = createRevealGate({ onChange: () => render() });
  boardContainer.addEventListener("pointerdown", () => {
    if (revealGate.isActive()) revealGate.skip();
  });

  function currentRecord() {
    return appState.profile?.soloRecords?.[recordKey] || null;
  }

  function renderRecordLine() {
    const record = currentRecord();
    recordLine.textContent = Number.isInteger(record?.best)
      ? `Rekormu: ${formatSoloScore(game, record.best)} • ${record.plays || 1}× main`
      : "Belum ada rekor. Ayo cetak rekor pertamamu!";
  }

  async function dispatch(action, { silent = false } = {}) {
    if (!state || destroyed) return { ok: false, reason: "Permainan sudah ditutup." };
    if (!silent) actionError.hidden = true;
    const check = game.validateAction(state, action, me);
    if (!check.ok) {
      if (!silent) {
        actionError.textContent = check.reason || "Gerakan tidak sah.";
        actionError.hidden = false;
      }
      return check;
    }
    state = game.applyAction(state, action, me);
    render();
    return { ok: true };
  }

  async function saveResult(score, round) {
    saveInfo = { status: "saving" };
    try {
      const merged = await withTimeout(
        saveSoloResult({ uid: me, gameId: game.id, variant, score }),
        CONNECT_TIMEOUT_MS
      );
      if (appState.profile) {
        appState.profile.soloRecords = { ...(appState.profile.soloRecords || {}), [recordKey]: merged.entry };
      }
      if (round === roundNumber) saveInfo = { status: "done", merged };
    } catch (err) {
      console.error("Gagal menyimpan rekor Main sendiri:", err);
      if (round === roundNumber) saveInfo = { status: "error" };
    }
    if (!destroyed && round === roundNumber) render();
  }

  function describeRecord(score) {
    if (!saveInfo || saveInfo.status === "saving") return "Menyimpan rekor…";
    if (saveInfo.status === "error") return "Rekor gagal disimpan. Periksa koneksi internetmu.";
    const { merged } = saveInfo;
    if (merged.previousBest === null) return "🏆 Rekor pertamamu tercatat!";
    if (merged.isNewBest) return `🏆 Rekor baru! Sebelumnya ${formatSoloScore(game, merged.previousBest)}.`;
    if (score === merged.best) return "Menyamai rekormu. Hebat!";
    return `Rekormu tetap ${formatSoloScore(game, merged.best)}. Coba lagi!`;
  }

  function renderResult(result, revealing) {
    if (!result || revealing) {
      resultPanel.hidden = true;
      return;
    }
    const score = game.getSoloScore(state);
    headline.textContent = "Selesai! 🎉";
    detail.textContent = `Kamu menyelesaikannya dengan ${formatSoloScore(game, score)}.`;
    recordNote.textContent = describeRecord(score);
    if (sceneRound !== roundNumber) {
      sceneRound = roundNumber;
      const scene = createResultScene({
        room: { players, playerOrder: [me], round: { number: roundNumber, result } },
        game
      });
      sceneSlot.replaceChildren(...(scene ? [scene] : []));
      sceneSlot.hidden = !scene;
    }
    resultPanel.hidden = false;
  }

  function render() {
    if (!state || destroyed) return;
    const result = game.getResult(state);
    const revealing = revealGate.observe({ number: roundNumber, result }, game.revealMs);

    if (result && savedRound !== roundNumber) {
      savedRound = roundNumber;
      saveResult(game.getSoloScore(state), roundNumber);
    }

    scoreLine.textContent = result
      ? `Selesai • ${formatSoloScore(game, game.getSoloScore(state))}`
      : `Main sendiri • ${formatSoloScore(game, game.getSoloScore(state))}`;
    scoreLine.className = result ? "room-turn-banner" : "room-turn-banner room-turn-banner--mine";
    renderRecordLine();

    const ctx = {
      state,
      me,
      players,
      mySecret: null,
      settings,
      isMyTurn: !result && game.getTurn(state) === me,
      revealing,
      skipReveal: () => revealGate.skip(),
      dispatch,
      async saveSecret() {}
    };
    if (!mounted) {
      mounted = true;
      game.mount(boardContainer, ctx);
    } else {
      game.update(ctx);
    }

    if (wasRevealing && !revealing && result) burstConfetti();
    wasRevealing = revealing;
    renderResult(result, revealing);
  }

  function startRound() {
    roundNumber += 1;
    savedRound = null;
    saveInfo = null;
    actionError.hidden = true;
    state = game.createInitialState({ playerUids: [me], settings, seed: makeSeed(me) });
    render();
  }

  const label = variantLabel(game, variant);
  container.appendChild(
    el(
      "main",
      { className: "shell-page" },
      createTopbar({ navigate, showBack: true, backTo: `/game/${game.id}` }),
      el(
        "section",
        { className: "solo-header" },
        el("h1", { text: `${game.icon || "🎮"} ${game.name}` }),
        el("p", { className: "muted", text: label ? `Main sendiri • ${label}` : "Main sendiri" }),
        recordLine
      ),
      el("div", { className: "room-play stack" }, scoreLine, boardContainer, actionError, resultPanel)
    )
  );

  startRound();

  return () => {
    destroyed = true;
    revealGate.reset();
    if (mounted && typeof game.unmount === "function") game.unmount();
  };
}
