import "../styles/solo.css";
import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import { getGameById } from "../games/index.js";
import { createRevealGate } from "../components/reveal-gate.js";
import { createResultScene } from "../components/result-scene.js";
import { burstConfetti } from "../components/confetti.js";
import { saveSoloResult } from "../firebase/solo-records.js";
import { withTimeout, CONNECT_TIMEOUT_MS } from "../app/with-timeout.js";
import { soloSettings, soloVariant, soloRecordKey, variantLabel, botOutcome } from "../app/solo-records.js";
import { createSoloEngine, BOT_UID, BOT_PLAYER } from "./solo-engine.js";
import { recordLineText, bannerText, resultTexts } from "./solo-result.js";

// Layar Main sendiri (docs/SPEC.md 3.10). Permainan berjalan di perangkat ini saja (lihat
// solo-engine.js); hanya hasil akhir yang disimpan sebagai catatan di profil.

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

function isPlayable(game) {
  if (!game?.solo) return false;
  return game.solo.mode === "bot"
    ? typeof game.getBotAction === "function"
    : typeof game.getSoloScore === "function";
}

export default function renderSoloScreen(container, { params, navigate }) {
  const game = getGameById(params.gameId);
  if (!isPlayable(game)) {
    renderMissing(container, navigate);
    return undefined;
  }

  const me = appState.user.uid;
  const chosen = appState.soloSettings?.gameId === game.id ? appState.soloSettings.values : {};
  const settings = soloSettings(game, chosen);
  const variant = soloVariant(game, settings);
  const recordKey = soloRecordKey(game.id, variant);
  const players = {
    [me]: { name: appState.profile?.displayName || "Kamu", avatar: appState.profile?.avatar || null },
    [BOT_UID]: BOT_PLAYER
  };

  let mounted = false;
  let destroyed = false;
  let wasRevealing = false;
  let savedRound = null;
  let saveInfo = null; // null | { status: "saving" | "done" | "error", info? }
  let sceneRound = null;
  const tally = { win: 0, lose: 0, draw: 0 }; // skor sesi lawan komputer

  const recordLine = el("p", { className: "solo-record" });
  const banner = el("div", { className: "room-turn-banner" });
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

  const engine = createSoloEngine({ game, me, settings, onChange: () => render() });
  const revealGate = createRevealGate({ onChange: () => render() });
  boardContainer.addEventListener("pointerdown", () => {
    if (revealGate.isActive()) revealGate.skip();
  });

  async function dispatch(action, { silent = false } = {}) {
    if (!silent) actionError.hidden = true;
    const res = await engine.dispatch(action);
    if (!res.ok && !silent) {
      actionError.textContent = res.reason || "Gerakan tidak sah.";
      actionError.hidden = false;
    }
    return res;
  }

  async function saveResult(round, payload) {
    saveInfo = { status: "saving" };
    try {
      const info = await withTimeout(
        saveSoloResult({ uid: me, gameId: game.id, variant, bot: engine.vsBot, ...payload }),
        CONNECT_TIMEOUT_MS
      );
      if (appState.profile) {
        appState.profile.soloRecords = { ...(appState.profile.soloRecords || {}), [recordKey]: info.entry };
      }
      if (round === engine.roundNumber) saveInfo = { status: "done", info };
    } catch (err) {
      console.error("Gagal menyimpan catatan Main sendiri:", err);
      if (round === engine.roundNumber) saveInfo = { status: "error" };
    }
    if (!destroyed && round === engine.roundNumber) render();
  }

  function onFinished(state, result) {
    const round = engine.roundNumber;
    savedRound = round;
    if (engine.vsBot) {
      const outcome = botOutcome(result, me);
      tally[outcome] += 1;
      saveResult(round, { outcome });
    } else {
      saveResult(round, { score: game.getSoloScore(state) });
    }
  }

  function renderResult(state, result, revealing) {
    if (!result || revealing) {
      resultPanel.hidden = true;
      return;
    }
    const texts = resultTexts({ game, state, result, me, vsBot: engine.vsBot, saveInfo, tally });
    headline.textContent = texts.headline;
    detail.textContent = texts.detail;
    recordNote.textContent = texts.note;
    if (sceneRound !== engine.roundNumber) {
      sceneRound = engine.roundNumber;
      const scene = createResultScene({
        room: { players, playerOrder: state.playerUids, round: { number: engine.roundNumber, result } },
        game
      });
      sceneSlot.replaceChildren(...(scene ? [scene] : []));
      sceneSlot.hidden = !scene;
    }
    resultPanel.hidden = false;
  }

  function render() {
    const state = engine.state;
    if (!state || destroyed) return;
    const result = game.getResult(state);
    const revealing = revealGate.observe({ number: engine.roundNumber, result }, game.revealMs);
    if (result && savedRound !== engine.roundNumber) onFinished(state, result);

    const isMyTurn = !result && game.getTurn(state) === me;
    const top = bannerText({ game, state, result, me, players, vsBot: engine.vsBot, isMyTurn, tally });
    banner.textContent = top.text;
    banner.className = top.mine ? "room-turn-banner room-turn-banner--mine" : "room-turn-banner";
    recordLine.textContent = recordLineText(game, appState.profile?.soloRecords?.[recordKey], engine.vsBot);

    const ctx = {
      state,
      me,
      players,
      mySecret: engine.mySecret,
      settings,
      isMyTurn,
      revealing,
      skipReveal: () => revealGate.skip(),
      dispatch,
      saveSecret: (data) => engine.saveSecret(data)
    };
    if (!mounted) {
      mounted = true;
      game.mount(boardContainer, ctx);
    } else {
      game.update(ctx);
    }

    // Konfeti hanya jika pemain menang, tepat saat hasil diumumkan setelah animasi.
    if (wasRevealing && !revealing && result && botOutcome(result, me) === "win") burstConfetti();
    wasRevealing = revealing;
    renderResult(state, result, revealing);
  }

  function startRound() {
    saveInfo = null;
    actionError.hidden = true;
    engine.start();
  }

  const label = variantLabel(game, variant);
  const mode = engine.vsBot ? "Lawan komputer" : "Main sendiri";
  container.appendChild(
    el(
      "main",
      { className: "shell-page" },
      createTopbar({ navigate, showBack: true, backTo: `/game/${game.id}` }),
      el(
        "section",
        { className: "solo-header" },
        el("h1", { text: `${game.icon || "🎮"} ${game.name}` }),
        el("p", { className: "muted", text: label ? `${mode} • ${label}` : mode }),
        recordLine
      ),
      el("div", { className: "room-play stack" }, banner, boardContainer, actionError, resultPanel)
    )
  );

  startRound();

  return () => {
    destroyed = true;
    engine.stop();
    revealGate.reset();
    if (mounted && typeof game.unmount === "function") game.unmount();
  };
}
